import { createPaymentReceiptPdf, PaymentReceiptData } from "@/lib/paymentReceipt";
import { sendEmail } from "@/lib/email";
import { readFile } from "node:fs/promises";
import path from "node:path";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendPaymentReceiptEmail(data: PaymentReceiptData) {
  const logo = await readFile(path.join(process.cwd(), "public", "images", "logo.png"));
  const logoDataUrl = `data:image/png;base64,${logo.toString("base64")}`;
  const { filename, content } = createPaymentReceiptPdf(data, logoDataUrl);
  const safeCourseTitle = escapeHtml(data.courseTitle);
  const safeStudentName = escapeHtml(data.studentName);
  const safeAmount = `INR ${(data.amountInPaise / 100).toFixed(2)}`;

  return sendEmail({
    to: data.studentEmail,
    subject: `EXSi payment receipt: ${data.courseTitle}`,
    html: `<div style="max-width:640px;margin:0 auto;font-family:Arial,Helvetica,sans-serif;color:#14243a;line-height:1.6">
      <div style="padding:20px 0;border-bottom:1px solid #dce5ef">
        <img src="https://www.exsitechnologies.com/images/logo.png" alt="EXSi Technologies" width="180" style="display:block;width:180px;height:auto" />
      </div>
      <div style="padding:20px 0">
        <h2 style="margin:0 0 12px;color:#0b1f45">Payment received</h2>
        <p>Hello ${safeStudentName},</p>
        <p>Your payment of <strong>${safeAmount}</strong> for <strong>${safeCourseTitle}</strong> has been verified.</p>
        <p>Your payment receipt is attached as a PDF for your records.</p>
        <p style="color:#5b6e86;font-size:13px">This is a payment receipt, not a GST tax invoice.</p>
        <p>EXSi Technologies<br><a href="mailto:hello@exsitechnologies.com">hello@exsitechnologies.com</a></p>
      </div>
    </div>`,
    attachments: [
      {
        filename,
        content: Buffer.from(content).toString("base64"),
        contentType: "application/pdf",
      },
    ],
  });
}
