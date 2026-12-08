import { NextResponse } from "next/server";
import { isAdminEmail } from "@/config/admins";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function getDiagramAdminContext() {
  const supabase = createClient();
  if (!supabase) {
    return { response: NextResponse.json({ error: "Supabase is not configured." }, { status: 503 }) };
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) {
    return { response: NextResponse.json({ error: "Sign in as an administrator." }, { status: 401 }) };
  }
  if (!user.email || !isAdminEmail(user.email)) {
    return { response: NextResponse.json({ error: "Administrator access required." }, { status: 403 }) };
  }

  const adminClient = createAdminClient();
  if (!adminClient) {
    return {
      response: NextResponse.json(
        { error: "Diagram activity management is not configured on the server." },
        { status: 503 }
      ),
    };
  }
  return { adminClient, user };
}

export async function getDiagramStudentContext() {
  const supabase = createClient();
  if (!supabase) {
    return { response: NextResponse.json({ error: "Supabase is not configured." }, { status: 503 }) };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return { response: NextResponse.json({ error: "Sign in to view activities." }, { status: 401 }) };
  }

  const { data: enrollments, error: enrollmentError } = await supabase
    .from("enrollments")
    .select("course_id")
    .eq("user_id", user.id)
    .eq("status", "approved");
  if (enrollmentError) {
    console.error("Could not verify diagram activity enrollment:", enrollmentError.message);
    return {
      response: NextResponse.json({ error: "Could not verify your course enrollment." }, { status: 500 }),
    };
  }
  if (!enrollments?.length) {
    return {
      response: NextResponse.json(
        { error: "Diagram activities are available to approved students." },
        { status: 403 }
      ),
    };
  }

  const adminClient = createAdminClient();
  if (!adminClient) {
    return {
      response: NextResponse.json(
        { error: "Diagram activities are not configured on the server." },
        { status: 503 }
      ),
    };
  }

  return {
    adminClient,
    user,
    courseIds: Array.from(new Set(enrollments.map((enrollment) => enrollment.course_id))),
  };
}
