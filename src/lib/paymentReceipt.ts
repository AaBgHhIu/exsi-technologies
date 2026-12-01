import { jsPDF } from "jspdf";

export interface PaymentReceiptData {
  courseTitle: string;
  studentName: string;
  studentEmail: string;
  studentPhone?: string;
  amountInPaise: number;
  paymentId: string;
  orderId: string;
  paidAt?: string;
}

export function createPaymentReceiptPdf(data: PaymentReceiptData, logoDataUrl: string): {
  filename: string;
  content: ArrayBuffer;
} {
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const left = 20;
  const right = 190;
  const logoWidth = 64;
  const logoProperties = pdf.getImageProperties(logoDataUrl);
  const logoHeight = (logoWidth * logoProperties.height) / logoProperties.width;
  let y = Math.max(34, 10 + logoHeight + 6);

  pdf.setProperties({
    title: `EXSi payment receipt - ${data.orderId}`,
    subject: `Verified payment for ${data.courseTitle}`,
    author: "EXSi Technologies",
  });

  pdf.addImage(logoDataUrl, "PNG", left, 10, logoWidth, logoHeight);
  pdf.setTextColor(11, 31, 69);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(14);
  pdf.text("Payment Receipt", right, 21, { align: "right" });
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  pdf.setTextColor(91, 110, 134);
  pdf.text("Verified online payment", right, 27, { align: "right" });

  pdf.setDrawColor(14, 111, 208);
  pdf.setLineWidth(0.6);
  pdf.line(left, y, right, y);
  y += 12;

  const addField = (label: string, value: string) => {
    const lines = pdf.splitTextToSize(value, right - 67);
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(11, 31, 69);
    pdf.text(label, left, y);
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(48, 65, 87);
    pdf.text(lines, 67, y);
    y += Math.max(lines.length * 5, 6) + 4;
  };

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(11);
  pdf.setTextColor(11, 31, 69);
  pdf.text("STUDENT", left, y);
  y += 7;
  pdf.setFontSize(10);
  addField("Name", data.studentName);
  addField("Email", data.studentEmail);
  if (data.studentPhone) addField("Phone", data.studentPhone);

  y += 3;
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(11);
  pdf.setTextColor(11, 31, 69);
  pdf.text("PAYMENT", left, y);
  y += 7;
  pdf.setFontSize(10);

  const parsedDate = data.paidAt ? new Date(data.paidAt) : null;
  const paymentDate =
    parsedDate && !Number.isNaN(parsedDate.getTime())
      ? parsedDate.toLocaleString("en-IN", {
          dateStyle: "medium",
          timeStyle: "short",
          timeZone: "Asia/Kolkata",
        })
      : "Date unavailable";
  addField("Date", paymentDate);
  addField("Course", data.courseTitle);
  addField("Payment method", "Razorpay");
  addField("Order ID", data.orderId);
  addField("Payment ID", data.paymentId);

  y += 3;
  pdf.setFillColor(245, 249, 255);
  pdf.setDrawColor(221, 232, 245);
  pdf.roundedRect(left, y, right - left, 24, 3, 3, "FD");
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(11);
  pdf.setTextColor(11, 31, 69);
  pdf.text("Payment status", left + 6, y + 9);
  pdf.setTextColor(5, 150, 105);
  pdf.text("PAID", right - 6, y + 9, { align: "right" });
  pdf.setFontSize(10);
  pdf.setTextColor(91, 110, 134);
  pdf.text("Total paid", left + 6, y + 18);
  pdf.setFontSize(12);
  pdf.setTextColor(11, 31, 69);
  pdf.text(`INR ${(data.amountInPaise / 100).toFixed(2)}`, right - 6, y + 18, {
    align: "right",
  });

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.setTextColor(91, 110, 134);
  pdf.text(
    "This receipt confirms the verified payment. It is not a GST tax invoice.",
    left,
    275
  );
  pdf.text("hello@exsitechnologies.com", left, 282);

  const safeReference = data.orderId.replace(/[^a-zA-Z0-9_-]/g, "");
  return {
    filename: `EXSi-payment-receipt-${safeReference || "payment"}.pdf`,
    content: pdf.output("arraybuffer"),
  };
}
