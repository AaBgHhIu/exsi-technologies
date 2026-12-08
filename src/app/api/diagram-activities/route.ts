import { NextResponse } from "next/server";
import { getDiagramStudentContext } from "@/lib/diagram-activity-auth";

export async function GET() {
  const result = await getDiagramStudentContext();
  if ("response" in result) return result.response;

  try {
    const { data: assignments, error: assignmentsError } = await result.adminClient
      .from("activity_courses")
      .select("activity_id,course_id")
      .in("course_id", result.courseIds);
    if (assignmentsError) throw new Error(`Could not load diagram course assignments: ${assignmentsError.message}`);

    const activityIds = Array.from(new Set((assignments || []).map((assignment) => assignment.activity_id)));
    if (!activityIds.length) return NextResponse.json({ activities: [] });

    const [{ data: activities, error: activitiesError }, { data: configs, error: configsError }, { data: submissions, error: submissionsError }] =
      await Promise.all([
        result.adminClient
          .from("course_activities")
          .select("id,slug,title,description,day_number,status,allow_resubmission")
          .in("id", activityIds)
          .eq("activity_type", "diagram")
          .neq("status", "draft")
          .order("day_number", { ascending: true }),
        result.adminClient
          .from("activity_diagram_configs")
          .select("activity_id,topic,difficulty,time_limit_minutes,submission_deadline")
          .in("activity_id", activityIds),
        result.adminClient
          .from("activity_diagram_submissions")
          .select("activity_id,status,submitted_at,evaluation_status,score,feedback,evaluated_at")
          .in("activity_id", activityIds)
          .eq("user_id", result.user.id),
      ]);

    if (activitiesError || configsError || submissionsError) {
      throw new Error(
        `Could not load diagram activities: ${
          activitiesError?.message || configsError?.message || submissionsError?.message
        }`
      );
    }

    const configByActivityId = new Map((configs || []).map((config) => [config.activity_id, config]));
    const submissionByActivityId = new Map(
      (submissions || []).map((submission) => [submission.activity_id, submission])
    );
    const coursesByActivityId = new Map<string, string[]>();
    const assignedCourseIds = Array.from(new Set((assignments || []).map((item) => item.course_id)));
    const { data: courses, error: coursesError } = await result.adminClient
      .from("courses")
      .select("id,title")
      .in("id", assignedCourseIds);
    if (coursesError) throw new Error(`Could not load diagram course names: ${coursesError.message}`);
    const courseNames = new Map((courses || []).map((course) => [course.id, course.title]));
    for (const assignment of assignments || []) {
      const courseName = courseNames.get(assignment.course_id);
      if (!courseName) continue;
      const current = coursesByActivityId.get(assignment.activity_id) || [];
      current.push(courseName);
      coursesByActivityId.set(assignment.activity_id, current);
    }

    const response = (activities || []).map((activity) => {
      const config = configByActivityId.get(activity.id);
      if (!config) throw new Error(`Diagram activity ${activity.id} has no configuration.`);
      const submission = submissionByActivityId.get(activity.id);
      const submissionStatus =
        submission?.status === "evaluated"
          ? "evaluated"
          : submission?.status === "submitted"
            ? "submitted"
            : submission
              ? "in_progress"
              : "not_started";
      return {
        ...activity,
        courses: coursesByActivityId.get(activity.id) || [],
        topic: config.topic,
        difficulty: config.difficulty,
        timeLimitMinutes: config.time_limit_minutes,
        submissionDeadline: config.submission_deadline,
        submission: submission
          ? {
              status: submissionStatus,
              submittedAt: submission.submitted_at,
              evaluationStatus: submission.evaluation_status,
              score: submission.score,
              feedback: submission.feedback,
              evaluatedAt: submission.evaluated_at,
            }
          : null,
      };
    });

    return NextResponse.json({ activities: response });
  } catch (error: unknown) {
    console.error(
      "Could not load diagram activities:",
      error instanceof Error ? error.message : "Unexpected error"
    );
    return NextResponse.json({ error: "Could not load diagram activities right now." }, { status: 500 });
  }
}
