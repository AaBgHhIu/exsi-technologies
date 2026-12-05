import { NextResponse } from "next/server";
import { isAdminEmail } from "@/config/admins";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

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

export async function GET() {
  try {
    const result = await getAdminClients();
    if ("error" in result) return result.error;

    const { data, error } = await result.adminClient
      .from("course_activities")
      .select("id,slug,title,description,day_number,status")
      .order("day_number", { ascending: true });

    if (error) {
      console.error("Could not load learning activities:", error.message);
      return NextResponse.json(
        { error: "Could not load learning activities. Apply the activities migration first." },
        { status: 500 }
      );
    }

    return NextResponse.json({ activities: data || [] });
  } catch (error: unknown) {
    console.error(
      "Could not load learning activities:",
      error instanceof Error ? error.message : "Unexpected error"
    );
    return NextResponse.json({ error: "Could not load learning activities." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const body = payload as { activityId?: unknown; status?: unknown };
  const activityId = typeof body.activityId === "string" ? body.activityId : "";
  const status = body.status;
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
      .select("id,slug,title,description,day_number,status")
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
