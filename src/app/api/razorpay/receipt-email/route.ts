import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sendPaymentReceiptEmail } from "@/lib/paymentReceiptEmail";

export async function POST(req: Request) {
  try {
    const supabase = createClient();
    if (!supabase) {
      return NextResponse.json(
        { success: false, error: "Supabase is not configured." },
        { status: 503 }
      );
    }

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();
    if (userError || !user) {
      return NextResponse.json(
        { success: false, error: "Sign in to email your receipt." },
        { status: 401 }
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid request." },
        { status: 400 }
      );
    }

    const enrollmentId =
      typeof body === "object" && body !== null && "enrollmentId" in body &&
      typeof body.enrollmentId === "string"
        ? body.enrollmentId
        : "";
    if (!enrollmentId) {
      return NextResponse.json(
        { success: false, error: "A registration is required." },
        { status: 400 }
      );
    }

    const { data: enrollment, error: enrollmentError } = await supabase
      .from("enrollments")
      .select(
        "id,status,student_name,phone,email,fee_amount,payment_id,order_id,payment_method,approved_at,courses!inner(title)"
      )
      .eq("id", enrollmentId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (enrollmentError || !enrollment) {
      return NextResponse.json(
        { success: false, error: "The registration was not found." },
        { status: 404 }
      );
    }
    if (
      enrollment.status !== "approved" ||
      enrollment.payment_method !== "online_razorpay" ||
      !enrollment.payment_id ||
      !enrollment.order_id
    ) {
      return NextResponse.json(
        { success: false, error: "There is no verified online payment receipt for this registration." },
        { status: 409 }
      );
    }

    const recipient = user.email || enrollment.email;
    if (!recipient) {
      return NextResponse.json(
        { success: false, error: "No email address is associated with this registration." },
        { status: 400 }
      );
    }

    const course = Array.isArray(enrollment.courses)
      ? enrollment.courses[0]
      : enrollment.courses;
    const result = await sendPaymentReceiptEmail({
      courseTitle: course?.title || "Course",
      studentName: enrollment.student_name,
      studentEmail: recipient,
      studentPhone: enrollment.phone || undefined,
      amountInPaise: enrollment.fee_amount * 100,
      paymentId: enrollment.payment_id,
      orderId: enrollment.order_id,
      paidAt: enrollment.approved_at || undefined,
    });

    if (!result.success) {
      console.error("Could not resend verified payment receipt:", result.reason);
      return NextResponse.json(
        {
          success: false,
          error:
            result.reason === "configuration"
              ? "Receipt email is not configured. Please contact EXSi support."
              : "The email provider could not accept the receipt. Please try again later.",
        },
        { status: result.reason === "configuration" ? 503 : 502 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error(
      "Could not resend verified payment receipt:",
      error instanceof Error ? error.message : "Unexpected email error"
    );
    return NextResponse.json(
      { success: false, error: "Could not send the receipt right now. Please try again later." },
      { status: 500 }
    );
  }
}
