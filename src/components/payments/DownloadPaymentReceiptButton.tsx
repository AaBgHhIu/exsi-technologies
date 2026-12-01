"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import type { PaymentReceiptData } from "@/lib/paymentReceipt";

export default function DownloadPaymentReceiptButton({
  courseTitle,
  studentName,
  studentEmail,
  studentPhone,
  amountInPaise,
  paymentId,
  orderId,
  paidAt,
}: PaymentReceiptData) {
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  async function downloadReceipt() {
    setGenerating(true);
    setError("");

    try {
      const { createPaymentReceiptPdf } = await import("@/lib/paymentReceipt");
      const { filename, content } = createPaymentReceiptPdf({
        courseTitle,
        studentName,
        studentEmail,
        studentPhone,
        amountInPaise,
        paymentId,
        orderId,
        paidAt,
      });
      const url = URL.createObjectURL(new Blob([content], { type: "application/pdf" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (downloadError) {
      console.error("Could not generate payment receipt:", downloadError);
      setError("Could not create the receipt. Please try again.");
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        onClick={downloadReceipt}
        disabled={generating}
        className="inline-flex items-center justify-center gap-2 rounded-full border border-[#cfdef2] bg-white px-5 py-2.5 text-sm font-semibold text-[#0b1f45] transition-colors hover:bg-[#f5f9ff] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Download size={16} />
        {generating ? "Preparing receipt..." : "Download payment receipt"}
      </button>
      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
