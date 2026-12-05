import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { isAdminEmail } from "@/config/admins";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type QuizQuestionInput = {
  prompt: string;
  options: string[];
  correctOption: number;
  points: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function getAdminClients() {
  const supabase = createClient();
  if (!supabase) {
    return {
      error: NextResponse.json({ error: "Supabase is not configured." }, { status: 503 }),
    };
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user?.email) {
    return {
      error: NextResponse.json({ error: "Sign in as an administrator." }, { status: 401 }),
    };
  }
  if (!isAdminEmail(user.email)) {
    return {
      error: NextResponse.json({ error: "Administrator access required." }, { status: 403 }),
    };
  }

  const adminClient = createAdminClient();
  if (!adminClient) {
    return {
      error: NextResponse.json(
        { error: "Activity management is not configured on the server." },
        { status: 503 }
      ),
    };
  }

  return { adminClient };
}

async function getActivityLeaderboard(
  adminClient: NonNullable<ReturnType<typeof createAdminClient>>,
  activityId: string
) {
  const attempts = [];
  let start = 0;
  const pageSize = 1000;

  while (true) {
    const { data, error } = await adminClient
      .from("activity_attempts")
      .select("user_id,score,total_points,submitted_at")
      .eq("activity_id", activityId)
      .order("score", { ascending: false })
      .order("submitted_at", { ascending: true })
      .range(start, start + pageSize - 1);
    if (error) {
      throw new Error(`Could not load activity leaderboard: ${error.message}`);
    }

    attempts.push(...(data || []));
    if (!data || data.length < pageSize) break;
    start += pageSize;
  }

  const userIds = Array.from(new Set(attempts.map((attempt) => attempt.user_id)));
  const namesById = new Map<string, string>();
  const profilePageSize = 500;
  for (let start = 0; start < userIds.length; start += profilePageSize) {
    const pageIds = userIds.slice(start, start + profilePageSize);
    const { data: profiles, error } = await adminClient
      .from("profiles")
      .select("id,full_name")
      .in("id", pageIds);
    if (error) throw new Error(`Could not load leaderboard student names: ${error.message}`);
    for (const profile of profiles || []) namesById.set(profile.id, profile.full_name);
  }

  let rank = 0;
  let previousScore: number | null = null;
  return attempts.map((attempt, index) => {
    if (attempt.score !== previousScore) rank = index + 1;
    previousScore = attempt.score;
    return {
      rank,
      studentName: namesById.get(attempt.user_id) || "Student",
      score: attempt.score,
      totalPoints: attempt.total_points,
      submittedAt: attempt.submitted_at,
    };
  });
}

export async function GET() {
  try {
    const result = await getAdminClients();
    if ("error" in result) return result.error;

    const { data: activityRows, error } = await result.adminClient
      .from("course_activities")
      .select("id,slug,title,description,day_number,status,activity_type")
      .order("day_number", { ascending: true });

    if (error) {
      console.error("Could not load learning activities:", error.message);
      return NextResponse.json(
        { error: "Could not load learning activities. Apply the activities migration first." },
        { status: 500 }
      );
    }

    const activityIds = (activityRows || []).map((activity) => activity.id);
    const [{ data: courses, error: coursesError }, { data: assignments, error: assignmentsError }] =
      await Promise.all([
        result.adminClient.from("courses").select("id,title").order("title"),
        activityIds.length
          ? result.adminClient
              .from("activity_courses")
              .select("activity_id,course_id")
              .in("activity_id", activityIds)
          : Promise.resolve({ data: [], error: null }),
      ]);

    if (coursesError || assignmentsError) {
      console.error("Could not load activity course assignments:", coursesError?.message || assignmentsError?.message);
      return NextResponse.json({ error: "Could not load activity course assignments." }, { status: 500 });
    }

    const coursesById = new Map((courses || []).map((course) => [course.id, course]));
    const coursesByActivityId = new Map<string, { id: string; title: string }[]>();
    for (const assignment of assignments || []) {
      const course = coursesById.get(assignment.course_id);
      if (!course) continue;
      const assigned = coursesByActivityId.get(assignment.activity_id) || [];
      assigned.push(course);
      coursesByActivityId.set(assignment.activity_id, assigned);
    }

    const activities = await Promise.all(
      (activityRows || []).map(async (activity) => ({
        ...activity,
        courses: coursesByActivityId.get(activity.id) || [],
        leaderboard: await getActivityLeaderboard(result.adminClient, activity.id),
      }))
    );

    return NextResponse.json({ activities, courses: courses || [] });
  } catch (error: unknown) {
    console.error(
      "Could not load learning activities:",
      error instanceof Error ? error.message : "Unexpected error"
    );
    return NextResponse.json(
      { error: "Could not load learning activities. Check the server logs for details." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (!isRecord(payload)) {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const title = typeof payload.title === "string" ? payload.title.trim() : "";
  const description = typeof payload.description === "string" ? payload.description.trim() : "";
  const dayNumber = payload.dayNumber;
  const courseIds = Array.isArray(payload.courseIds)
    ? Array.from(new Set(payload.courseIds.filter((id): id is string => typeof id === "string")))
    : [];
  const questions: QuizQuestionInput[] = [];

  if (Array.isArray(payload.questions)) {
    for (const item of payload.questions) {
      if (!isRecord(item) || !Array.isArray(item.options)) {
        return NextResponse.json({ error: "Each question must include valid options." }, { status: 400 });
      }

      const questionPrompt = typeof item.prompt === "string" ? item.prompt.trim() : "";
      const options = item.options.map((option) => (typeof option === "string" ? option.trim() : ""));
      const correctOption = item.correctOption;
      const points = item.points;
      if (
        !questionPrompt ||
        questionPrompt.length > 2000 ||
        options.length < 2 ||
        options.length > 6 ||
        options.some((option) => !option || option.length > 500) ||
        !Number.isInteger(correctOption) ||
        (correctOption as number) < 0 ||
        (correctOption as number) >= options.length ||
        !Number.isInteger(points) ||
        (points as number) < 1 ||
        (points as number) > 100
      ) {
        return NextResponse.json({ error: "A question or its answers are invalid." }, { status: 400 });
      }

      questions.push({
        prompt: questionPrompt,
        options,
        correctOption: correctOption as number,
        points: points as number,
      });
    }
  }

  if (
    !title ||
    title.length > 160 ||
    description.length > 2000 ||
    !Number.isInteger(dayNumber) ||
    (dayNumber as number) < 1 ||
    (dayNumber as number) > 365 ||
    courseIds.length !== 1 ||
    questions.length < 1 ||
    questions.length > 100
  ) {
    return NextResponse.json(
      { error: "Add a title, day, exactly one course, and one to 100 valid questions." },
      { status: 400 }
    );
  }

  try {
    const result = await getAdminClients();
    if ("error" in result) return result.error;

    const { data: courses, error: coursesError } = await result.adminClient
      .from("courses")
      .select("id")
      .in("id", courseIds);
    if (coursesError) {
      console.error("Could not validate activity courses:", coursesError.message);
      return NextResponse.json({ error: "Could not validate the selected courses." }, { status: 500 });
    }
    if ((courses || []).length !== courseIds.length) {
      return NextResponse.json({ error: "One or more selected courses do not exist." }, { status: 400 });
    }

    const baseSlug =
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 60) || "quiz";
    const { data: activity, error: activityError } = await result.adminClient
      .from("course_activities")
      .insert({
        course_id: courseIds[0],
        slug: `${baseSlug}-${randomUUID()}`,
        title,
        description,
        day_number: dayNumber,
        activity_type: "quiz",
        status: "draft",
      })
      .select("id,slug,title,description,day_number,status,activity_type")
      .single();

    if (activityError || !activity) {
      console.error("Could not create learning activity:", activityError?.message);
      return NextResponse.json({ error: "Could not create this quiz." }, { status: 500 });
    }

    const { error: assignmentError } = await result.adminClient.from("activity_courses").insert(
      courseIds.map((courseId) => ({ activity_id: activity.id, course_id: courseId }))
    );
    if (assignmentError) {
      console.error("Could not assign quiz to courses:", assignmentError.message);
      const { error: cleanupError } = await result.adminClient
        .from("course_activities")
        .delete()
        .eq("id", activity.id);
      if (cleanupError) console.error("Could not clean up incomplete quiz:", cleanupError.message);
      return NextResponse.json({ error: "Could not assign this quiz to the selected courses." }, { status: 500 });
    }

    const { error: questionsError } = await result.adminClient.from("activity_questions").insert(
      questions.map((question, index) => ({
        activity_id: activity.id,
        position: index + 1,
        prompt: question.prompt,
        options: question.options,
        correct_option: question.correctOption,
        points: question.points,
      }))
    );
    if (questionsError) {
      console.error("Could not save quiz questions:", questionsError.message);
      const { error: cleanupError } = await result.adminClient
        .from("course_activities")
        .delete()
        .eq("id", activity.id);
      if (cleanupError) console.error("Could not clean up incomplete quiz:", cleanupError.message);
      return NextResponse.json({ error: "Could not save the quiz questions." }, { status: 500 });
    }

    return NextResponse.json({ activity }, { status: 201 });
  } catch (error: unknown) {
    console.error(
      "Could not create learning activity:",
      error instanceof Error ? error.message : "Unexpected error"
    );
    return NextResponse.json({ error: "Could not create this quiz." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (!isRecord(payload)) {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const activityId = typeof payload.activityId === "string" ? payload.activityId : "";
  const status = payload.status;
  if (!activityId || (status !== "open" && status !== "closed" && status !== "draft")) {
    return NextResponse.json({ error: "Activity and a valid status are required." }, { status: 400 });
  }

  try {
    const result = await getAdminClients();
    if ("error" in result) return result.error;

    if (status === "open") {
      const { data: questions, error: questionsError } = await result.adminClient
        .from("activity_questions")
        .select("id")
        .eq("activity_id", activityId);
      if (questionsError) {
        console.error("Could not validate activity questions:", questionsError.message);
        return NextResponse.json({ error: "Could not validate the quiz before opening it." }, { status: 500 });
      }
      if (!questions?.length) {
        return NextResponse.json(
          { error: "This activity has no questions and cannot be opened." },
          { status: 409 }
        );
      }
    }

    const { data, error } = await result.adminClient
      .from("course_activities")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", activityId)
      .select("id,slug,title,description,day_number,status,activity_type")
      .maybeSingle();

    if (error) {
      console.error("Could not update activity status:", error.message);
      return NextResponse.json({ error: "Could not update this activity." }, { status: 500 });
    }
    if (!data) {
      return NextResponse.json({ error: "Activity not found." }, { status: 404 });
    }

    return NextResponse.json({ activity: data });
  } catch (error: unknown) {
    console.error(
      "Could not update activity status:",
      error instanceof Error ? error.message : "Unexpected error"
    );
    return NextResponse.json({ error: "Could not update this activity." }, { status: 500 });
  }
}
