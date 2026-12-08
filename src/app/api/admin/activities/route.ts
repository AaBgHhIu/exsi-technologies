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

async function getCourseOverallLeaderboard(
  adminClient: NonNullable<ReturnType<typeof createAdminClient>>,
  activityIds: string[]
) {
  if (!activityIds.length) return [];

  const { data: questions, error: questionsError } = await adminClient
    .from("activity_questions")
    .select("activity_id,points")
    .in("activity_id", activityIds);
  if (questionsError) throw new Error(`Could not load course activity points: ${questionsError.message}`);

  const totalPoints = (questions || []).reduce((total, question) => total + question.points, 0);
  if (!totalPoints) return [];

  const attempts = [];
  let start = 0;
  const pageSize = 1000;
  while (true) {
    const { data, error } = await adminClient
      .from("activity_attempts")
      .select("user_id,score,submitted_at")
      .in("activity_id", activityIds)
      .order("score", { ascending: false })
      .range(start, start + pageSize - 1);
    if (error) throw new Error(`Could not load course leaderboard: ${error.message}`);
    attempts.push(...(data || []));
    if (!data || data.length < pageSize) break;
    start += pageSize;
  }

  const totalsByUser = new Map<
    string,
    { score: number; activitiesCompleted: number; submittedAt: string }
  >();
  for (const attempt of attempts) {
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

  const userIds = Array.from(totalsByUser.keys());
  const namesById = new Map<string, string>();
  const profilePageSize = 500;
  for (let offset = 0; offset < userIds.length; offset += profilePageSize) {
    const { data: profiles, error } = await adminClient
      .from("profiles")
      .select("id,full_name")
      .in("id", userIds.slice(offset, offset + profilePageSize));
    if (error) throw new Error(`Could not load course leaderboard names: ${error.message}`);
    for (const profile of profiles || []) namesById.set(profile.id, profile.full_name);
  }

  const ranked = Array.from(totalsByUser.entries())
    .map(([userId, result]) => ({
      userId,
      studentName: namesById.get(userId) || "Student",
      score: result.score,
      totalPoints,
      percentage: Math.round((result.score / totalPoints) * 10000) / 100,
      activitiesCompleted: result.activitiesCompleted,
      submittedAt: result.submittedAt,
    }))
    .sort((left, right) => right.score - left.score || left.studentName.localeCompare(right.studentName));

  let rank = 0;
  let previousScore: number | null = null;
  return ranked.map((entry, index) => {
    if (entry.score !== previousScore) rank = index + 1;
    previousScore = entry.score;
    return {
      rank,
      studentName: entry.studentName,
      score: entry.score,
      totalPoints: entry.totalPoints,
      percentage: entry.percentage,
      activitiesCompleted: entry.activitiesCompleted,
      submittedAt: entry.submittedAt,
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

    const activityById = new Map((activityRows || []).map((activity) => [activity.id, activity]));
    const activityIdsByCourse = new Map<string, string[]>();
    for (const assignment of assignments || []) {
      const activity = activityById.get(assignment.activity_id);
      if (
        !activity ||
        activity.status === "draft" ||
        (activity.activity_type !== "quiz" && activity.activity_type !== "block_sort")
      ) continue;
      const assigned = activityIdsByCourse.get(assignment.course_id) || [];
      assigned.push(assignment.activity_id);
      activityIdsByCourse.set(assignment.course_id, assigned);
    }

    const overallLeaderboards = await Promise.all(
      (courses || []).map(async (course) => ({
        courseId: course.id,
        courseTitle: course.title,
        entries: await getCourseOverallLeaderboard(
          result.adminClient,
          activityIdsByCourse.get(course.id) || []
        ),
      }))
    );

    return NextResponse.json({ activities, courses: courses || [], overallLeaderboards });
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
  const activityType = payload.activityType === "block_sort" ? "block_sort" : payload.activityType === "quiz" ? "quiz" : "";
  const courseIds = Array.isArray(payload.courseIds)
    ? Array.from(new Set(payload.courseIds.filter((id): id is string => typeof id === "string")))
    : [];
  const questions: QuizQuestionInput[] = [];

  if (activityType === "quiz" && Array.isArray(payload.questions)) {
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

  if (activityType === "block_sort" && Array.isArray(payload.blocks)) {
    const blocks: { prompt: string; label: string; points: number }[] = [];
    for (const item of payload.blocks) {
      if (!isRecord(item)) {
        return NextResponse.json({ error: "Each diagram block must include a description and label." }, { status: 400 });
      }
      const prompt = typeof item.prompt === "string" ? item.prompt.trim() : "";
      const label = typeof item.label === "string" ? item.label.trim() : "";
      const points = item.points;
      if (
        !prompt ||
        prompt.length > 2000 ||
        !label ||
        label.length > 200 ||
        !Number.isInteger(points) ||
        (points as number) < 1 ||
        (points as number) > 100
      ) {
        return NextResponse.json({ error: "A diagram block or its label is invalid." }, { status: 400 });
      }
      blocks.push({ prompt, label, points: points as number });
    }

    const labels = blocks.map((block) => block.label);
    if (
      blocks.length < 2 ||
      blocks.length > 30 ||
      new Set(labels.map((label) => label.toLocaleLowerCase())).size !== labels.length
    ) {
      return NextResponse.json(
        { error: "A block activity needs 2 to 30 blocks with unique labels." },
        { status: 400 }
      );
    }

    for (const block of blocks) {
      questions.push({
        prompt: block.prompt,
        options: labels,
        correctOption: labels.indexOf(block.label),
        points: block.points,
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
    !activityType ||
    courseIds.length !== 1 ||
    questions.length < 1 ||
    questions.length > (activityType === "block_sort" ? 30 : 100)
  ) {
    return NextResponse.json(
      { error: "Add a title, day, exactly one course, and valid questions or diagram blocks." },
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
        .slice(0, 60) || "activity";
    const { data: activity, error: activityError } = await result.adminClient
      .from("course_activities")
      .insert({
        course_id: courseIds[0],
        slug: `${baseSlug}-${randomUUID()}`,
        title,
        description,
        day_number: dayNumber,
        activity_type: activityType,
        status: "draft",
      })
      .select("id,slug,title,description,day_number,status,activity_type")
      .single();

    if (activityError || !activity) {
      console.error("Could not create learning activity:", activityError?.message);
      return NextResponse.json({ error: "Could not create this activity." }, { status: 500 });
    }

    const { error: assignmentError } = await result.adminClient.from("activity_courses").insert(
      courseIds.map((courseId) => ({ activity_id: activity.id, course_id: courseId }))
    );
    if (assignmentError) {
      console.error("Could not assign activity to its course:", assignmentError.message);
      const { error: cleanupError } = await result.adminClient
        .from("course_activities")
        .delete()
        .eq("id", activity.id);
      if (cleanupError) console.error("Could not clean up incomplete activity:", cleanupError.message);
      return NextResponse.json({ error: "Could not assign this activity to the selected course." }, { status: 500 });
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
      console.error("Could not save activity questions:", questionsError.message);
      const { error: cleanupError } = await result.adminClient
        .from("course_activities")
        .delete()
        .eq("id", activity.id);
      if (cleanupError) console.error("Could not clean up incomplete activity:", cleanupError.message);
      return NextResponse.json({ error: "Could not save this activity's questions." }, { status: 500 });
    }

    return NextResponse.json({ activity }, { status: 201 });
  } catch (error: unknown) {
    console.error(
      "Could not create learning activity:",
      error instanceof Error ? error.message : "Unexpected error"
    );
    return NextResponse.json({ error: "Could not create this activity." }, { status: 500 });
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
        return NextResponse.json({ error: "Could not validate this activity before opening it." }, { status: 500 });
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
    if (!data) return NextResponse.json({ error: "Activity not found." }, { status: 404 });

    return NextResponse.json({ activity: data });
  } catch (error: unknown) {
    console.error(
      "Could not update activity status:",
      error instanceof Error ? error.message : "Unexpected error"
    );
    return NextResponse.json({ error: "Could not update this activity." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  if (!isRecord(payload)) {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const action = payload.action;
  const activityId = typeof payload.activityId === "string" ? payload.activityId : "";
  const courseId = typeof payload.courseId === "string" ? payload.courseId : "";
  if (
    (action === "delete-activity" && !activityId) ||
    (action === "clear-activity" && !activityId) ||
    (action === "clear-course" && !courseId) ||
    (action !== "delete-activity" && action !== "clear-activity" && action !== "clear-course")
  ) {
    return NextResponse.json({ error: "Choose an activity or course action." }, { status: 400 });
  }

  try {
    const result = await getAdminClients();
    if ("error" in result) return result.error;
    const adminClient = result.adminClient;

    if (action === "delete-activity") {
      const { data, error } = await adminClient
        .from("course_activities")
        .delete()
        .eq("id", activityId)
        .select("id")
        .maybeSingle();
      if (error) {
        console.error("Could not delete activity:", error.message);
        return NextResponse.json({ error: "Could not delete this activity." }, { status: 500 });
      }
      if (!data) return NextResponse.json({ error: "Activity not found." }, { status: 404 });
      return NextResponse.json({ success: true });
    }

    if (action === "clear-activity") {
      const { data: activity, error: activityError } = await adminClient
        .from("course_activities")
        .select("id")
        .eq("id", activityId)
        .maybeSingle();
      if (activityError) {
        console.error("Could not find activity to reset:", activityError.message);
        return NextResponse.json({ error: "Could not load this activity." }, { status: 500 });
      }
      if (!activity) {
        return NextResponse.json({ error: "Activity not found." }, { status: 404 });
      }
      const { data: attempts, error } = await adminClient
        .from("activity_attempts")
        .delete()
        .eq("activity_id", activityId)
        .select("id");
      if (error) {
        console.error("Could not clear activity attempts:", error.message);
        return NextResponse.json({ error: "Could not clear this activity leaderboard." }, { status: 500 });
      }
      return NextResponse.json({ success: true, deletedAttempts: attempts?.length || 0 });
    }

    const { data: course, error: courseError } = await adminClient
      .from("courses")
      .select("id")
      .eq("id", courseId)
      .maybeSingle();
    if (courseError) {
      console.error("Could not find course to reset:", courseError.message);
      return NextResponse.json({ error: "Could not load this course." }, { status: 500 });
    }
    if (!course) return NextResponse.json({ error: "Course not found." }, { status: 404 });

    const { data: assignments, error: assignmentsError } = await adminClient
      .from("activity_courses")
      .select("activity_id")
      .eq("course_id", courseId);
    if (assignmentsError) {
      console.error("Could not find course activities to reset:", assignmentsError.message);
      return NextResponse.json({ error: "Could not clear course leaderboards." }, { status: 500 });
    }

    const activityIds = Array.from(new Set((assignments || []).map((assignment) => assignment.activity_id)));
    if (!activityIds.length) return NextResponse.json({ success: true, deletedAttempts: 0 });

    const { data: attempts, error } = await adminClient
      .from("activity_attempts")
      .delete()
      .in("activity_id", activityIds)
      .select("id");
    if (error) {
      console.error("Could not clear course attempts:", error.message);
      return NextResponse.json({ error: "Could not clear course leaderboards." }, { status: 500 });
    }

    return NextResponse.json({ success: true, deletedAttempts: attempts?.length || 0 });
  } catch (error: unknown) {
    console.error(
      "Could not update activity leaderboard data:",
      error instanceof Error ? error.message : "Unexpected error"
    );
    return NextResponse.json({ error: "Could not update leaderboard data." }, { status: 500 });
  }
}
