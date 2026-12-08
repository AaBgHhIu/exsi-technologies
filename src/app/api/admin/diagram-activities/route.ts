import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import {
  parseDiagram,
  parseDiagramBlocks,
} from "@/lib/diagram-activities";
import { getDiagramAdminContext } from "@/lib/diagram-activity-auth";
import { createAdminClient } from "@/lib/supabase/admin";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseActivityInput(payload: Record<string, unknown>) {
  const title = typeof payload.title === "string" ? payload.title.trim() : "";
  const description = typeof payload.description === "string" ? payload.description.trim() : "";
  const topic = typeof payload.topic === "string" ? payload.topic.trim() : "";
  const instructions = typeof payload.instructions === "string" ? payload.instructions.trim() : "";
  const difficulty = payload.difficulty;
  const dayNumber = payload.dayNumber;
  const timeLimitMinutes = payload.timeLimitMinutes;
  const submissionDeadline =
    typeof payload.submissionDeadline === "string" && payload.submissionDeadline.trim()
      ? new Date(payload.submissionDeadline)
      : null;
  const referenceImageUrl =
    typeof payload.referenceImageUrl === "string" ? payload.referenceImageUrl.trim() : "";
  const blocks = parseDiagramBlocks(payload.blocks);
  const referenceDiagram = blocks ? parseDiagram(payload.referenceDiagram, blocks) : null;

  if (
    !title ||
    title.length > 160 ||
    description.length > 2000 ||
    !topic ||
    topic.length > 120 ||
    instructions.length > 2000 ||
    !["beginner", "intermediate", "advanced"].includes(String(difficulty)) ||
    !Number.isInteger(dayNumber) ||
    (dayNumber as number) < 1 ||
    (dayNumber as number) > 365 ||
    (timeLimitMinutes !== null && timeLimitMinutes !== "" && (
      !Number.isInteger(timeLimitMinutes) ||
      (timeLimitMinutes as number) < 1 ||
      (timeLimitMinutes as number) > 480
    )) ||
    (payload.allowResubmission !== undefined && typeof payload.allowResubmission !== "boolean") ||
    !blocks ||
    !referenceDiagram ||
    referenceDiagram.nodes.length < 2 ||
    (referenceImageUrl !== "" && !/^https?:\/\/\S+$/i.test(referenceImageUrl)) ||
    (submissionDeadline && !Number.isFinite(submissionDeadline.getTime()))
  ) {
    return null;
  }

  return {
    title,
    description,
    topic,
    instructions,
    difficulty: difficulty as "beginner" | "intermediate" | "advanced",
    dayNumber: dayNumber as number,
    timeLimitMinutes:
      timeLimitMinutes === null || timeLimitMinutes === "" ? null : (timeLimitMinutes as number),
    submissionDeadline: submissionDeadline?.toISOString() || null,
    referenceImageUrl: referenceImageUrl || null,
    allowResubmission: payload.allowResubmission === true,
    blocks,
    referenceDiagram,
  };
}

async function validateCourse(
  adminClient: NonNullable<ReturnType<typeof createAdminClient>>,
  courseId: string
) {
  const { data, error } = await adminClient.from("courses").select("id").eq("id", courseId).maybeSingle();
  if (error) throw new Error(`Could not validate the selected course: ${error.message}`);
  return Boolean(data);
}

export async function GET() {
  const result = await getDiagramAdminContext();
  if ("response" in result) return result.response;

  try {
    const { data: activities, error: activitiesError } = await result.adminClient
      .from("course_activities")
      .select("id,slug,title,description,day_number,status,allow_resubmission")
      .eq("activity_type", "diagram")
      .order("created_at", { ascending: false });
    if (activitiesError) throw new Error(`Could not load diagram activities: ${activitiesError.message}`);

    const activityIds = (activities || []).map((activity) => activity.id);
    const [{ data: courses, error: coursesError }, { data: assignments, error: assignmentsError }, { data: configs, error: configsError }, { data: submissions, error: submissionsError }] =
      await Promise.all([
        result.adminClient.from("courses").select("id,title").order("title"),
        activityIds.length
          ? result.adminClient.from("activity_courses").select("activity_id,course_id").in("activity_id", activityIds)
          : Promise.resolve({ data: [], error: null }),
        activityIds.length
          ? result.adminClient.from("activity_diagram_configs").select("*").in("activity_id", activityIds)
          : Promise.resolve({ data: [], error: null }),
        activityIds.length
          ? result.adminClient.from("activity_diagram_submissions").select("*").in("activity_id", activityIds).order("submitted_at", { ascending: false })
          : Promise.resolve({ data: [], error: null }),
      ]);
    if (coursesError || assignmentsError || configsError || submissionsError) {
      throw new Error(
        `Could not load diagram activity data: ${
          coursesError?.message ||
          assignmentsError?.message ||
          configsError?.message ||
          submissionsError?.message
        }`
      );
    }

    const coursesById = new Map((courses || []).map((course) => [course.id, course]));
    const coursesByActivityId = new Map<string, { id: string; title: string }[]>();
    for (const assignment of assignments || []) {
      const course = coursesById.get(assignment.course_id);
      if (!course) continue;
      const current = coursesByActivityId.get(assignment.activity_id) || [];
      current.push(course);
      coursesByActivityId.set(assignment.activity_id, current);
    }
    const configByActivityId = new Map((configs || []).map((config) => [config.activity_id, config]));

    const userIds = Array.from(new Set((submissions || []).map((submission) => submission.user_id)));
    const namesById = new Map<string, string>();
    for (let offset = 0; offset < userIds.length; offset += 500) {
      const { data: profiles, error } = await result.adminClient
        .from("profiles")
        .select("id,full_name")
        .in("id", userIds.slice(offset, offset + 500));
      if (error) throw new Error(`Could not load diagram submission names: ${error.message}`);
      for (const profile of profiles || []) namesById.set(profile.id, profile.full_name);
    }

    const submissionsByActivityId = new Map<string, unknown[]>();
    for (const submission of submissions || []) {
      const current = submissionsByActivityId.get(submission.activity_id) || [];
      current.push({
        id: submission.id,
        userId: submission.user_id,
        studentName: (namesById.get(submission.user_id) || "Student").trim() || "Student",
        diagram: submission.diagram,
        status: submission.status,
        submittedAt: submission.submitted_at,
        evaluationStatus: submission.evaluation_status,
        suggestedScore: submission.suggested_score,
        evaluationDetails: submission.evaluation_details,
        score: submission.score,
        feedback: submission.feedback,
        evaluatedAt: submission.evaluated_at,
      });
      submissionsByActivityId.set(submission.activity_id, current);
    }

    return NextResponse.json({
      courses: courses || [],
      activities: (activities || []).map((activity) => ({
        ...activity,
        courses: coursesByActivityId.get(activity.id) || [],
        config: configByActivityId.get(activity.id) || null,
        submissions: submissionsByActivityId.get(activity.id) || [],
      })),
    });
  } catch (error: unknown) {
    console.error(
      "Could not load admin diagram activities:",
      error instanceof Error ? error.message : "Unexpected error"
    );
    return NextResponse.json({ error: "Could not load diagram activities right now." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid activity request." }, { status: 400 });
  }
  if (!isRecord(payload)) return NextResponse.json({ error: "Invalid activity request." }, { status: 400 });

  const activityInput = parseActivityInput(payload);
  const courseId = typeof payload.courseId === "string" ? payload.courseId : "";
  if (!activityInput || !courseId) {
    return NextResponse.json({ error: "Complete the activity details and reference diagram." }, { status: 400 });
  }

  const result = await getDiagramAdminContext();
  if ("response" in result) return result.response;

  try {
    if (!(await validateCourse(result.adminClient, courseId))) {
      return NextResponse.json({ error: "Select a valid course." }, { status: 400 });
    }

    const slugBase =
      activityInput.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) ||
      "block-diagram";
    const { data: activity, error: activityError } = await result.adminClient
      .from("course_activities")
      .insert({
        course_id: courseId,
        slug: `${slugBase}-${randomUUID()}`,
        title: activityInput.title,
        description: activityInput.description,
        day_number: activityInput.dayNumber,
        activity_type: "diagram",
        status: "draft",
        allow_resubmission: activityInput.allowResubmission,
      })
      .select("id,slug,title,status")
      .single();
    if (activityError || !activity) {
      console.error("Could not create diagram activity:", activityError?.message);
      return NextResponse.json({ error: "Could not create this diagram activity." }, { status: 500 });
    }

    const { error: assignmentError } = await result.adminClient
      .from("activity_courses")
      .insert({ activity_id: activity.id, course_id: courseId });
    if (assignmentError) {
      console.error("Could not assign diagram activity:", assignmentError.message);
      const { error: cleanupError } = await result.adminClient
        .from("course_activities")
        .delete()
        .eq("id", activity.id);
      if (cleanupError) console.error("Could not clean up incomplete diagram activity:", cleanupError.message);
      return NextResponse.json({ error: "Could not assign this activity to its course." }, { status: 500 });
    }

    const { error: configError } = await result.adminClient.from("activity_diagram_configs").insert({
      activity_id: activity.id,
      topic: activityInput.topic,
      difficulty: activityInput.difficulty,
      instructions: activityInput.instructions,
      blocks: activityInput.blocks,
      reference_diagram: activityInput.referenceDiagram,
      reference_image_url: activityInput.referenceImageUrl,
      time_limit_minutes: activityInput.timeLimitMinutes,
      submission_deadline: activityInput.submissionDeadline,
    });
    if (configError) {
      console.error("Could not save diagram activity configuration:", configError.message);
      const { error: cleanupError } = await result.adminClient
        .from("course_activities")
        .delete()
        .eq("id", activity.id);
      if (cleanupError) console.error("Could not clean up incomplete diagram activity:", cleanupError.message);
      return NextResponse.json({ error: "Could not save the diagram activity configuration." }, { status: 500 });
    }

    return NextResponse.json({ activity }, { status: 201 });
  } catch (error: unknown) {
    console.error(
      "Could not create diagram activity:",
      error instanceof Error ? error.message : "Unexpected error"
    );
    return NextResponse.json({ error: "Could not create this diagram activity." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid activity request." }, { status: 400 });
  }
  if (!isRecord(payload) || typeof payload.activityId !== "string" || typeof payload.action !== "string") {
    return NextResponse.json({ error: "Invalid activity request." }, { status: 400 });
  }

  const result = await getDiagramAdminContext();
  if ("response" in result) return result.response;
  const activityId = payload.activityId;

  try {
    if (payload.action === "evaluate") {
      const submissionId = typeof payload.submissionId === "string" ? payload.submissionId : "";
      const evaluationStatus = payload.evaluationStatus;
      const score = payload.score;
      const feedback = typeof payload.feedback === "string" ? payload.feedback.trim() : "";
      if (
        !submissionId ||
        !["correct", "partially_correct", "incorrect"].includes(String(evaluationStatus)) ||
        !Number.isInteger(score) ||
        (score as number) < 0 ||
        (score as number) > 100 ||
        feedback.length > 2000
      ) {
        return NextResponse.json({ error: "Provide a valid evaluation, score, and feedback." }, { status: 400 });
      }

      const { data: submission, error } = await result.adminClient
        .from("activity_diagram_submissions")
        .update({
          status: "evaluated",
          evaluation_status: evaluationStatus,
          score,
          feedback,
          evaluated_by: result.user.id,
          evaluated_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", submissionId)
        .eq("activity_id", activityId)
        .in("status", ["submitted", "evaluated"])
        .select("id,status,evaluation_status,score,feedback,evaluated_at")
        .maybeSingle();
      if (error || !submission) {
        console.error("Could not evaluate diagram submission:", error?.message);
        return NextResponse.json({ error: "Could not evaluate this submission." }, { status: error ? 500 : 404 });
      }
      return NextResponse.json({ submission });
    }

    if (payload.action === "status") {
      const status = payload.status;
      if (status !== "open" && status !== "closed" && status !== "draft") {
        return NextResponse.json({ error: "Choose a valid activity status." }, { status: 400 });
      }
      if (status === "open") {
        const { data: config, error } = await result.adminClient
          .from("activity_diagram_configs")
          .select("blocks,reference_diagram")
          .eq("activity_id", activityId)
          .maybeSingle();
        if (error) {
          console.error("Could not validate diagram reference:", error.message);
          return NextResponse.json({ error: "Could not validate the reference diagram." }, { status: 500 });
        }
        const blocks = config ? parseDiagramBlocks(config.blocks) : null;
        const reference = config && blocks ? parseDiagram(config.reference_diagram, blocks) : null;
        if (!reference || reference.nodes.length < 2) {
          return NextResponse.json({ error: "Add a valid reference diagram before publishing." }, { status: 409 });
        }
      }
      const { data: activity, error } = await result.adminClient
        .from("course_activities")
        .update({ status, updated_at: new Date().toISOString() })
        .eq("id", activityId)
        .eq("activity_type", "diagram")
        .select("id,status")
        .maybeSingle();
      if (error || !activity) {
        return NextResponse.json({ error: "Could not update this activity." }, { status: error ? 500 : 404 });
      }
      return NextResponse.json({ activity });
    }

    if (payload.action === "update") {
      const activityInput = parseActivityInput(payload);
      if (!activityInput) {
        return NextResponse.json({ error: "Complete the activity details and reference diagram." }, { status: 400 });
      }
      const { data: activity, error: activityError } = await result.adminClient
        .from("course_activities")
        .update({
          title: activityInput.title,
          description: activityInput.description,
          day_number: activityInput.dayNumber,
          allow_resubmission: activityInput.allowResubmission,
          updated_at: new Date().toISOString(),
        })
        .eq("id", activityId)
        .eq("activity_type", "diagram")
        .select("id,title,description,day_number,status,allow_resubmission")
        .maybeSingle();
      if (activityError || !activity) {
        return NextResponse.json({ error: "Could not update this activity." }, { status: activityError ? 500 : 404 });
      }
      const { data: updatedConfig, error: configError } = await result.adminClient
        .from("activity_diagram_configs")
        .update({
          topic: activityInput.topic,
          difficulty: activityInput.difficulty,
          instructions: activityInput.instructions,
          blocks: activityInput.blocks,
          reference_diagram: activityInput.referenceDiagram,
          reference_image_url: activityInput.referenceImageUrl,
          time_limit_minutes: activityInput.timeLimitMinutes,
          submission_deadline: activityInput.submissionDeadline,
          updated_at: new Date().toISOString(),
        })
        .eq("activity_id", activityId)
        .select("activity_id")
        .maybeSingle();
      if (configError || !updatedConfig) {
        console.error(
          "Could not update diagram activity configuration:",
          configError?.message || "Configuration row was not found"
        );
        return NextResponse.json(
          { error: "Could not update the activity configuration." },
          { status: configError ? 500 : 404 }
        );
      }
      return NextResponse.json({ activity });
    }

    return NextResponse.json({ error: "Choose a valid activity action." }, { status: 400 });
  } catch (error: unknown) {
    console.error(
      "Could not update diagram activity:",
      error instanceof Error ? error.message : "Unexpected error"
    );
    return NextResponse.json({ error: "Could not update this diagram activity." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid activity request." }, { status: 400 });
  }
  if (!isRecord(payload) || typeof payload.activityId !== "string") {
    return NextResponse.json({ error: "Activity is required." }, { status: 400 });
  }

  const result = await getDiagramAdminContext();
  if ("response" in result) return result.response;

  const { data, error } = await result.adminClient
    .from("course_activities")
    .delete()
    .eq("id", payload.activityId)
    .eq("activity_type", "diagram")
    .select("id")
    .maybeSingle();
  if (error || !data) {
    console.error("Could not delete diagram activity:", error?.message);
    return NextResponse.json({ error: "Could not delete this diagram activity." }, { status: error ? 500 : 404 });
  }
  return NextResponse.json({ success: true });
}
