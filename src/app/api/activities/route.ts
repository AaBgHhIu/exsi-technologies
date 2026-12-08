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

type ActivityRow = {
  id: string;
  slug: string;
  title: string;
  description: string;
  day_number: number;
  status: "draft" | "open" | "closed";
  activity_type: "quiz" | "debug" | "block_sort" | "diagram";
};

type ActivityQuestionRow = QuestionRow & { activity_id: string };
type ActivityAttemptRow = {
  activity_id: string;
  user_id: string;
  score: number;
  total_points: number;
  submitted_at: string;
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
    courseIds: Array.from(new Set(enrollments.map((enrollment) => enrollment.course_id))),
  };
}

async function loadActivityQuestions(
  adminClient: NonNullable<ReturnType<typeof createAdminClient>>,
  activityIds: string[]
) {
  const rows: ActivityQuestionRow[] = [];
  for (let idOffset = 0; idOffset < activityIds.length; idOffset += 500) {
    const activityIdBatch = activityIds.slice(idOffset, idOffset + 500);
    let offset = 0;
    while (true) {
      const { data, error } = await adminClient
        .from("activity_questions")
        .select("id,activity_id,position,prompt,options,points")
        .in("activity_id", activityIdBatch)
        .order("activity_id")
        .order("position")
        .range(offset, offset + 999);
      if (error) throw new Error(`Could not load activity questions: ${error.message}`);
      rows.push(...((data || []) as ActivityQuestionRow[]));
      if (!data || data.length < 1000) break;
      offset += 1000;
    }
  }
  return rows;
}

async function loadActivityAttempts(
  adminClient: NonNullable<ReturnType<typeof createAdminClient>>,
  activityIds: string[]
) {
  const rows: ActivityAttemptRow[] = [];
  for (let idOffset = 0; idOffset < activityIds.length; idOffset += 500) {
    const activityIdBatch = activityIds.slice(idOffset, idOffset + 500);
    let offset = 0;
    while (true) {
      const { data, error } = await adminClient
        .from("activity_attempts")
        .select("activity_id,user_id,score,total_points,submitted_at")
        .in("activity_id", activityIdBatch)
        .order("activity_id")
        .order("score", { ascending: false })
        .order("submitted_at", { ascending: true })
        .range(offset, offset + 999);
      if (error) throw new Error(`Could not load activity attempts: ${error.message}`);
      rows.push(...(data || []));
      if (!data || data.length < 1000) break;
      offset += 1000;
    }
  }
  return rows;
}

async function loadProfileNames(
  adminClient: NonNullable<ReturnType<typeof createAdminClient>>,
  userIds: string[]
) {
  const namesById = new Map<string, string>();
  for (let offset = 0; offset < userIds.length; offset += 500) {
    const { data, error } = await adminClient
      .from("profiles")
      .select("id,full_name")
      .in("id", userIds.slice(offset, offset + 500));
    if (error) throw new Error(`Could not load leaderboard names: ${error.message}`);
    for (const profile of data || []) namesById.set(profile.id, profile.full_name);
  }
  return namesById;
}

function getActivityLeaderboard(
  attempts: ActivityAttemptRow[],
  namesById: Map<string, string>,
  currentUserId: string
) {
  const sortedAttempts = [...attempts].sort(
    (left, right) =>
      right.score - left.score || left.submitted_at.localeCompare(right.submitted_at)
  );
  const rankByScore = new Map<number, number>();
  sortedAttempts.forEach((attempt, index) => {
    if (!rankByScore.has(attempt.score)) rankByScore.set(attempt.score, index + 1);
  });
  const leaderboard = sortedAttempts.slice(0, 100).map((attempt) => {
    const fullName = namesById.get(attempt.user_id) || "Student";
    return {
      rank: rankByScore.get(attempt.score) || 0,
      displayName: fullName.trim().split(/\s+/)[0] || "Student",
      score: attempt.score,
      totalPoints: attempt.total_points,
      submittedAt: attempt.submitted_at,
      isCurrentUser: attempt.user_id === currentUserId,
    };
  });
  const currentUserAttempt = sortedAttempts.find((attempt) => attempt.user_id === currentUserId);
  const currentUserRank = currentUserAttempt ? rankByScore.get(currentUserAttempt.score) || null : null;

  return { entries: leaderboard, currentUserRank };
}

function getOverallLeaderboard(
  activityIds: string[],
  questionsByActivityId: Map<string, ActivityQuestionRow[]>,
  attemptsByActivityId: Map<string, ActivityAttemptRow[]>,
  namesById: Map<string, string>,
  currentUserId: string
) {
  let totalPoints = 0;
  for (const activityId of activityIds) {
    for (const question of questionsByActivityId.get(activityId) || []) {
      totalPoints += question.points;
    }
  }

  if (!totalPoints) return {
    totalPoints: 0,
    studentScore: 0,
    studentRank: null,
    studentActivitiesCompleted: 0,
    studentPercentage: 0,
    entries: [],
  };

  const totalsByUser = new Map<
    string,
    { score: number; activitiesCompleted: number; submittedAt: string }
  >();
  for (const activityId of activityIds) {
    for (const attempt of attemptsByActivityId.get(activityId) || []) {
      const current = totalsByUser.get(attempt.user_id) || {
        score: 0,
        activitiesCompleted: 0,
        submittedAt: attempt.submitted_at,
      };
      current.score += attempt.score;
      current.activitiesCompleted += 1;
      if (attempt.submitted_at > current.submittedAt) current.submittedAt = attempt.submitted_at;
      totalsByUser.set(attempt.user_id, current);
    }
  }

  const ranked = Array.from(totalsByUser.entries())
    .map(([userId, result]) => ({
      userId,
      fullName: namesById.get(userId) || "Student",
      score: result.score,
      totalPoints,
      percentage: Math.round((result.score / totalPoints) * 10000) / 100,
      activitiesCompleted: result.activitiesCompleted,
      submittedAt: result.submittedAt,
    }))
    .sort((left, right) => right.score - left.score || left.fullName.localeCompare(right.fullName));

  let rank = 0;
  let previousScore: number | null = null;
  const entries = ranked.map((entry, index) => {
    if (entry.score !== previousScore) rank = index + 1;
    previousScore = entry.score;
    return {
      rank,
      displayName: entry.fullName.trim().split(/\s+/)[0] || "Student",
      score: entry.score,
      totalPoints: entry.totalPoints,
      percentage: entry.percentage,
      activitiesCompleted: entry.activitiesCompleted,
      submittedAt: entry.submittedAt,
      isCurrentUser: entry.userId === currentUserId,
    };
  });
  const studentEntry = entries.find((entry) => entry.isCurrentUser);

  return {
    totalPoints,
    studentScore: studentEntry?.score || 0,
    studentRank: studentEntry?.rank || null,
    studentActivitiesCompleted: studentEntry?.activitiesCompleted || 0,
    studentPercentage: studentEntry?.percentage || 0,
    entries: entries.slice(0, 10),
  };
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
    const [{ data: enrolledCourses, error: enrolledCoursesError }, { data: courseActivities, error: activitiesError }] =
      await Promise.all([
        result.adminClient
          .from("courses")
          .select("id,title")
          .in("id", result.courseIds)
          .order("title"),
        activityIds.length
          ? result.adminClient
              .from("course_activities")
              .select("id,slug,title,description,day_number,status,activity_type")
              .in("id", activityIds)
              .order("day_number", { ascending: true })
          : Promise.resolve({ data: [], error: null }),
      ]);
    if (enrolledCoursesError) {
      console.error("Could not load activity course names:", enrolledCoursesError.message);
      return NextResponse.json({ error: "Could not load course activities." }, { status: 500 });
    }
    if (activitiesError) {
      console.error("Could not load course activities:", activitiesError.message);
      return NextResponse.json(
        { error: "Could not load activities. The activities database migration may not be applied yet." },
        { status: 500 }
      );
    }
    const activities = (courseActivities || []) as ActivityRow[];
    const courseNames = new Map((enrolledCourses || []).map((course) => [course.id, course.title]));
    const coursesByActivityId = new Map<string, string[]>();
    for (const assignment of assignments || []) {
      const courseName = courseNames.get(assignment.course_id);
      if (!courseName) continue;
      const assigned = coursesByActivityId.get(assignment.activity_id) || [];
      assigned.push(courseName);
      coursesByActivityId.set(assignment.activity_id, assigned);
    }

    const activityById = new Map(activities.map((activity) => [activity.id, activity]));
    const scoredActivityIds = activities
      .filter(
        (activity) =>
          activity.status !== "draft" &&
          (activity.activity_type === "quiz" || activity.activity_type === "block_sort")
      )
      .map((activity) => activity.id);
    const [questionRows, attemptRows] = await Promise.all([
      loadActivityQuestions(result.adminClient, scoredActivityIds),
      loadActivityAttempts(result.adminClient, activityIds),
    ]);

    const questionsByActivityId = new Map<string, ActivityQuestionRow[]>();
    for (const question of questionRows) {
      const current = questionsByActivityId.get(question.activity_id) || [];
      current.push(question);
      questionsByActivityId.set(question.activity_id, current);
    }

    const attemptsByActivityId = new Map<string, ActivityAttemptRow[]>();
    for (const attempt of attemptRows) {
      const current = attemptsByActivityId.get(attempt.activity_id) || [];
      current.push(attempt);
      attemptsByActivityId.set(attempt.activity_id, current);
    }
    const userIds = Array.from(new Set(attemptRows.map((attempt) => attempt.user_id)));
    const namesById = await loadProfileNames(result.adminClient, userIds);

    const responseActivities = activities.map((activity) => {
      const activityAttempts = attemptsByActivityId.get(activity.id) || [];
      const currentAttempt = activityAttempts.find((attempt) => attempt.user_id === result.user.id);
      const leaderboard =
        activity.status === "open" || currentAttempt
          ? getActivityLeaderboard(activityAttempts, namesById, result.user.id)
          : { entries: [], currentUserRank: null };
      const questions =
        activity.status === "open" && !currentAttempt
          ? (questionsByActivityId.get(activity.id) || []).map(({ activity_id, ...question }) => question)
          : [];

      return {
        ...activity,
        courses: coursesByActivityId.get(activity.id) || [],
        questions,
        attempt: currentAttempt
          ? {
              score: currentAttempt.score,
              total_points: currentAttempt.total_points,
              submitted_at: currentAttempt.submitted_at,
            }
          : null,
        leaderboard: leaderboard.entries,
        currentUserRank: leaderboard.currentUserRank,
      };
    });

    const overallLeaderboards = (enrolledCourses || []).map((course) => {
      const courseActivityIds = (assignments || [])
        .filter((assignment) => assignment.course_id === course.id)
        .map((assignment) => activityById.get(assignment.activity_id))
        .filter(
          (activity): activity is ActivityRow =>
            activity !== undefined &&
            activity.status !== "draft" &&
            (activity.activity_type === "quiz" || activity.activity_type === "block_sort")
        )
        .map((activity) => activity.id);

      return {
        courseId: course.id,
        courseTitle: course.title,
        ...getOverallLeaderboard(
          courseActivityIds,
          questionsByActivityId,
          attemptsByActivityId,
          namesById,
          result.user.id
        ),
      };
    });

    return NextResponse.json({ activities: responseActivities, overallLeaderboards });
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
