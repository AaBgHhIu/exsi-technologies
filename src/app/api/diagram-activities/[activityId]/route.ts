import { NextResponse } from "next/server";
import { evaluateDiagram, parseDiagram, parseDiagramBlocks } from "@/lib/diagram-activities";
import { getDiagramStudentContext } from "@/lib/diagram-activity-auth";
import { createAdminClient } from "@/lib/supabase/admin";

type RouteContext = { params: { activityId: string } };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function getStudentActivity(
  activityId: string,
  courseIds: string[],
  userId: string,
  adminClient: NonNullable<ReturnType<typeof createAdminClient>>
) {
  const { data: activity, error: activityError } = await adminClient
    .from("course_activities")
    .select("id,slug,title,description,day_number,status,allow_resubmission")
    .eq("id", activityId)
    .eq("activity_type", "diagram")
    .maybeSingle();
  if (activityError || !activity) {
    return { response: NextResponse.json({ error: "Diagram activity not found." }, { status: 404 }) };
  }

  const { data: assignment, error: assignmentError } = await adminClient
    .from("activity_courses")
    .select("activity_id")
    .eq("activity_id", activityId)
    .in("course_id", courseIds)
    .limit(1)
    .maybeSingle();
  if (assignmentError || !assignment) {
    return { response: NextResponse.json({ error: "Diagram activity not found." }, { status: 404 }) };
  }

  const [{ data: config, error: configError }, { data: submission, error: submissionError }] =
    await Promise.all([
      adminClient
        .from("activity_diagram_configs")
        .select("topic,difficulty,instructions,blocks,reference_diagram,reference_image_url,time_limit_minutes,submission_deadline")
        .eq("activity_id", activityId)
        .maybeSingle(),
      adminClient
        .from("activity_diagram_submissions")
        .select("id,diagram,status,started_at,submitted_at,evaluation_status,score,feedback,evaluated_at")
        .eq("activity_id", activityId)
        .eq("user_id", userId)
        .maybeSingle(),
    ]);

  if (configError || submissionError || !config) {
    console.error(
      "Could not load student diagram activity:",
      configError?.message || submissionError?.message || "Configuration is missing"
    );
    return {
      response: NextResponse.json({ error: "Could not load this diagram activity." }, { status: 500 }),
    };
  }

  return { activity, config, submission: submission || null };
}

export async function GET(_request: Request, { params }: RouteContext) {
  const result = await getDiagramStudentContext();
  if ("response" in result) return result.response;

  try {
    const data = await getStudentActivity(
      params.activityId,
      result.courseIds,
      result.user.id,
      result.adminClient
    );
    if ("response" in data) return data.response;
    if (data.activity.status === "draft") {
      return NextResponse.json({ error: "This activity is not available." }, { status: 404 });
    }

    return NextResponse.json({
      activity: {
        ...data.activity,
        topic: data.config.topic,
        difficulty: data.config.difficulty,
        instructions: data.config.instructions,
        blocks: data.config.blocks,
        referenceImageUrl: data.config.reference_image_url,
        timeLimitMinutes: data.config.time_limit_minutes,
        submissionDeadline: data.config.submission_deadline,
      },
      submission: data.submission
        ? {
            id: data.submission.id,
            diagram: data.submission.diagram,
            status: data.submission.status,
            startedAt: data.submission.started_at,
            submittedAt: data.submission.submitted_at,
            evaluationStatus: data.submission.evaluation_status,
            score: data.submission.score,
            feedback: data.submission.feedback,
            evaluatedAt: data.submission.evaluated_at,
          }
        : null,
    });
  } catch (error: unknown) {
    console.error(
      "Could not load student diagram activity:",
      error instanceof Error ? error.message : "Unexpected error"
    );
    return NextResponse.json({ error: "Could not load this activity right now." }, { status: 500 });
  }
}

export async function POST(request: Request, { params }: RouteContext) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid diagram submission." }, { status: 400 });
  }
  if (!isRecord(payload) || (payload.action !== "save" && payload.action !== "submit")) {
    return NextResponse.json({ error: "Choose save or submit for this diagram." }, { status: 400 });
  }

  const result = await getDiagramStudentContext();
  if ("response" in result) return result.response;

  try {
    const activityData = await getStudentActivity(
      params.activityId,
      result.courseIds,
      result.user.id,
      result.adminClient
    );
    if ("response" in activityData) return activityData.response;
    const { activity, config, submission: existing } = activityData;
    if (activity.status !== "open") {
      return NextResponse.json({ error: "This activity is not currently open." }, { status: 409 });
    }

    const blocks = parseDiagramBlocks(config.blocks);
    const diagram = parseDiagram(payload.diagram, blocks || []);
    if (!blocks || !diagram) {
      return NextResponse.json(
        { error: "The diagram contains invalid blocks, positions, ports, or connections." },
        { status: 400 }
      );
    }
    if (payload.action === "submit" && diagram.nodes.length === 0) {
      return NextResponse.json({ error: "Add at least one block before submitting." }, { status: 400 });
    }

    const now = new Date();
    const deadline = config.submission_deadline ? new Date(config.submission_deadline) : null;
    if (deadline && Number.isFinite(deadline.getTime()) && now > deadline) {
      return NextResponse.json({ error: "The submission deadline has passed." }, { status: 409 });
    }
    if (existing && existing.status !== "draft" && !activity.allow_resubmission) {
      return NextResponse.json({ error: "This diagram has already been submitted." }, { status: 409 });
    }

    const restartTimer = existing?.status !== "draft";
    const startedAt = restartTimer ? now.toISOString() : existing?.started_at || now.toISOString();
    if (config.time_limit_minutes && now.getTime() > new Date(startedAt).getTime() + config.time_limit_minutes * 60_000) {
      return NextResponse.json({ error: "The activity time limit has expired." }, { status: 409 });
    }

    let suggestedScore: number | null = null;
    let evaluationDetails: ReturnType<typeof evaluateDiagram> | null = null;
    if (payload.action === "submit") {
      const referenceDiagram = parseDiagram(config.reference_diagram, blocks);
      if (!referenceDiagram) {
        console.error("Could not score student diagram: invalid reference diagram", params.activityId);
        return NextResponse.json({ error: "The activity reference diagram is invalid." }, { status: 500 });
      }
      evaluationDetails = evaluateDiagram(referenceDiagram, diagram);
      suggestedScore = evaluationDetails.suggestedScore;
    }

    const { data: saved, error: saveError } = await result.adminClient
      .from("activity_diagram_submissions")
      .upsert(
        {
          activity_id: activity.id,
          user_id: result.user.id,
          diagram,
          status: payload.action === "submit" ? "submitted" : "draft",
          started_at: startedAt,
          submitted_at: payload.action === "submit" ? now.toISOString() : null,
          evaluation_status: null,
          suggested_score: suggestedScore,
          evaluation_details: evaluationDetails,
          score: null,
          feedback: "",
          evaluated_by: null,
          evaluated_at: null,
          updated_at: now.toISOString(),
        },
        { onConflict: "activity_id,user_id" }
      )
      .select("id,status,started_at,submitted_at")
      .single();
    if (saveError || !saved) {
      console.error("Could not save student diagram:", saveError?.message);
      return NextResponse.json({ error: "Could not save this diagram." }, { status: 500 });
    }

    return NextResponse.json({ success: true, submission: saved });
  } catch (error: unknown) {
    console.error(
      "Could not save student diagram:",
      error instanceof Error ? error.message : "Unexpected error"
    );
    return NextResponse.json({ error: "Could not save this diagram right now." }, { status: 500 });
  }
}
