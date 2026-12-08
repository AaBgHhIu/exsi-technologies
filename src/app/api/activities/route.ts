import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type QuestionRow = {
  id: string;
  position: number;
  prompt: string;
  options: string[];
  points: number;
};

async function getApprovedStudent() {
  const supabase = createClient();
  if (!supabase) {
    return {
      response: NextResponse.json({ error: "Supabase is not configured." }, { status: 503 }),
    };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return {
      response: NextResponse.json({ error: "Sign in to view course activities." }, { status: 401 }),
    };
  }

  const { data: enrollments, error: enrollmentError } = await supabase
    .from("enrollments")
    .select("course_id")
    .eq("user_id", user.id)
    .eq("status", "approved");

  if (enrollmentError) {
    console.error("Could not verify activity enrollment:", enrollmentError.message);
    return {
      response: NextResponse.json({ error: "Could not verify your course enrollment." }, { status: 500 }),
    };
  }
  if (!enrollments?.length) {
    return {
      response: NextResponse.json(
        { error: "Activities are available to approved students in this course." },
        { status: 403 }
      ),
    };
  }

  const adminClient = createAdminClient();
  if (!adminClient) {
    return {
      response: NextResponse.json(
        { error: "Learning activities are not configured on the server." },
        { status: 503 }
      ),
    };
  }

  return {
    user,
    adminClient,
    courseIds: enrollments.map((enrollment) => enrollment.course_id),
  };
}

async function getLeaderboard(
  adminClient: NonNullable<ReturnType<typeof createAdminClient>>,
  activityId: string,
  currentUserId: string
) {
  const { data: attempts, error: attemptsError } = await adminClient
    .from("activity_attempts")
    .select("user_id,score,total_points,submitted_at")
    .eq("activity_id", activityId)
    .order("score", { ascending: false })
    .order("submitted_at", { ascending: true })
    .limit(1000);

  if (attemptsError) {
    throw new Error(`Could not load activity leaderboard: ${attemptsError.message}`);
  }

  const userIds = Array.from(new Set((attempts || []).map((attempt) => attempt.user_id)));
  const namesById = new Map<string, string>();
  if (userIds.length) {
    const { data: profiles, error: profilesError } = await adminClient
      .from("profiles")
      .select("id,full_name")
      .in("id", userIds);
    if (profilesError) {
      throw new Error(`Could not load leaderboard names: ${profilesError.message}`);
    }
    for (const profile of profiles || []) namesById.set(profile.id, profile.full_name);
  }

  const allEntries = attempts || [];
  const leaderboard = allEntries.slice(0, 100).map((attempt) => {
    const firstPlaceAtScore = allEntries.findIndex((entry) => entry.score === attempt.score);
    return {
      rank: firstPlaceAtScore + 1,
      displayName: (namesById.get(attempt.user_id) || "Student").trim().split(/\s+/)[0],
      score: attempt.score,
      totalPoints: attempt.total_points,
      submittedAt: attempt.submitted_at,
      isCurrentUser: attempt.user_id === currentUserId,
    };
  });
  const currentUserAttempt = allEntries.find((attempt) => attempt.user_id === currentUserId);
  const currentUserRank = currentUserAttempt
    ? allEntries.findIndex((attempt) => attempt.score === currentUserAttempt.score) + 1
    : null;

  return { entries: leaderboard, currentUserRank };
}

export async function GET() {
  try {
    const result = await getApprovedStudent();
    if ("response" in result) return result.response;

    const { data: assignments, error: assignmentsError } = await result.adminClient
      .from("activity_courses")
      .select("activity_id,course_id")
      .in("course_id", result.courseIds);
    if (assignmentsError) {
      console.error("Could not load activity course assignments:", assignmentsError.message);
      return NextResponse.json({ error: "Could not load course activities." }, { status: 500 });
    }

    const activityIds = Array.from(new Set((assignments || []).map((assignment) => assignment.activity_id)));
    if (!activityIds.length) return NextResponse.json({ activities: [] });

    const { data: activities, error: activitiesError } = await result.adminClient
      .from("course_activities")
      .select("id,slug,title,description,day_number,status,activity_type")
      .in("id", activityIds)
      .order("day_number", { ascending: true });
    if (activitiesError) {
      console.error("Could not load course activities:", activitiesError.message);
      return NextResponse.json(
        { error: "Could not load activities. The activities database migration may not be applied yet." },
        { status: 500 }
      );
    }

    const assignedCourseIds = Array.from(
      new Set((assignments || []).map((assignment) => assignment.course_id))
    );
    const { data: enrolledCourses, error: enrolledCoursesError } = await result.adminClient
      .from("courses")
      .select("id,title")
      .in("id", assignedCourseIds);
    if (enrolledCoursesError) {
      console.error("Could not load activity course names:", enrolledCoursesError.message);
      return NextResponse.json({ error: "Could not load course activities." }, { status: 500 });
    }
    const courseNames = new Map((enrolledCourses || []).map((course) => [course.id, course.title]));
    const coursesByActivityId = new Map<string, string[]>();
    for (const assignment of assignments || []) {
      const courseName = courseNames.get(assignment.course_id);
      if (!courseName) continue;
      const assigned = coursesByActivityId.get(assignment.activity_id) || [];
      assigned.push(courseName);
      coursesByActivityId.set(assignment.activity_id, assigned);
    }

    const responseActivities = [];
    for (const activity of activities || []) {
      const { data: attempt, error: attemptError } = await result.adminClient
        .from("activity_attempts")
        .select("score,total_points,submitted_at")
        .eq("activity_id", activity.id)
        .eq("user_id", result.user.id)
        .maybeSingle();
      if (attemptError) throw new Error(`Could not load your quiz result: ${attemptError.message}`);

      const leaderboard =
        activity.status === "open" || attempt
          ? await getLeaderboard(result.adminClient, activity.id, result.user.id)
          : { entries: [], currentUserRank: null };

      let questions: QuestionRow[] = [];
      if (activity.status === "open" && !attempt) {
        const { data, error: questionsError } = await result.adminClient
          .from("activity_questions")
          .select("id,position,prompt,options,points")
          .eq("activity_id", activity.id)
          .order("position", { ascending: true });
        if (questionsError) throw new Error(`Could not load quiz questions: ${questionsError.message}`);
        questions = (data || []) as QuestionRow[];
      }

      responseActivities.push({
        ...activity,
        courses: coursesByActivityId.get(activity.id) || [],
        questions,
        attempt: attempt || null,
        leaderboard: leaderboard.entries,
        currentUserRank: leaderboard.currentUserRank,
      });
    }

    return NextResponse.json({ activities: responseActivities });
  } catch (error: unknown) {
    console.error(
      "Could not load course activities:",
      error instanceof Error ? error.message : "Unexpected error"
    );
    return NextResponse.json({ error: "Could not load activities right now." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid quiz submission." }, { status: 400 });
  }

  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    return NextResponse.json({ error: "Invalid quiz submission." }, { status: 400 });
  }
  const body = payload as { activityId?: unknown; answers?: unknown };
  const activityId = typeof body.activityId === "string" ? body.activityId : "";
  const answers =
    typeof body.answers === "object" && body.answers !== null && !Array.isArray(body.answers)
      ? (body.answers as Record<string, unknown>)
      : null;
  if (!activityId || !answers) {
    return NextResponse.json({ error: "Quiz answers are required." }, { status: 400 });
  }

  const result = await getApprovedStudent();
  if ("response" in result) return result.response;

  try {
    const { data: activity, error: activityError } = await result.adminClient
      .from("course_activities")
      .select("id,status,activity_type")
      .eq("id", activityId)
      .maybeSingle();
    if (activityError || !activity) {
      return NextResponse.json({ error: "Activity not found." }, { status: 404 });
    }
    if (activity.activity_type !== "quiz" && activity.activity_type !== "block_sort") {
      return NextResponse.json({ error: "This activity type is not available yet." }, { status: 409 });
    }
    const { data: assignment, error: assignmentError } = await result.adminClient
      .from("activity_courses")
      .select("activity_id")
      .eq("activity_id", activityId)
      .in("course_id", result.courseIds)
      .limit(1)
      .maybeSingle();
    if (assignmentError || !assignment) {
      return NextResponse.json({ error: "Activity not found." }, { status: 404 });
    }
    if (activity.status !== "open") {
      return NextResponse.json({ error: "This activity is not currently open." }, { status: 409 });
    }

    const { data: questions, error: questionsError } = await result.adminClient
      .from("activity_questions")
      .select("id,options,correct_option,points")
      .eq("activity_id", activityId)
      .order("position", { ascending: true });
    if (questionsError || !questions?.length) {
      console.error("Could not load answer key for activity:", questionsError?.message);
      return NextResponse.json({ error: "Could not score this activity." }, { status: 500 });
    }
    if (
      Object.keys(answers).length !== questions.length ||
      questions.some(
        (question) =>
          !Number.isInteger(answers[question.id]) ||
          (answers[question.id] as number) < 0 ||
          (answers[question.id] as number) >= (question.options as unknown[]).length
      )
    ) {
      return NextResponse.json({ error: "Answer every question before submitting." }, { status: 400 });
    }
    if (
      activity.activity_type === "block_sort" &&
      new Set(Object.values(answers)).size !== questions.length
    ) {
      return NextResponse.json(
        { error: "Use each diagram label exactly once." },
        { status: 400 }
      );
    }

    let score = 0;
    let totalPoints = 0;
    for (const question of questions) {
      totalPoints += question.points;
      if (answers[question.id] === question.correct_option) score += question.points;
    }

    const { error: insertError } = await result.adminClient.from("activity_attempts").insert({
      activity_id: activityId,
      user_id: result.user.id,
      answers,
      score,
      total_points: totalPoints,
    });
    if (insertError) {
      if (insertError.code === "23505") {
        return NextResponse.json(
          { error: "You have already submitted this quiz. Your attempt cannot be changed." },
          { status: 409 }
        );
      }
      console.error("Could not save quiz attempt:", insertError.message);
      return NextResponse.json({ error: "Could not save your quiz attempt." }, { status: 500 });
    }

    return NextResponse.json({ success: true, score, totalPoints });
  } catch (error: unknown) {
    console.error(
      "Could not submit quiz:",
      error instanceof Error ? error.message : "Unexpected error"
    );
    return NextResponse.json({ error: "Could not submit your quiz right now." }, { status: 500 });
  }
}
