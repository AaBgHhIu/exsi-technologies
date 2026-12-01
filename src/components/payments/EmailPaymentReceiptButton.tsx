"use client";

import { useState } from "react";
import { Mail } from "lucide-react";

export default function EmailPaymentReceiptButton({
  enrollmentId,
}: {
  enrollmentId: string;
}) {
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function emailReceipt() {
    setSending(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch("/api/razorpay/receipt-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enrollmentId }),
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Could not email the receipt.");
      }

      setMessage("Receipt email request accepted. Check your inbox and spam folder.");
    } catch (sendError) {
      setError(
        sendError instanceof Error
          ? sendError.message
          : "Could not email the receipt. Please try again."
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        onClick={emailReceipt}
        disabled={sending}
        className="inline-flex items-center justify-center gap-2 rounded-full border border-[#cfdef2] bg-white px-5 py-2.5 text-sm font-semibold text-[#0b1f45] transition-colors hover:bg-[#f5f9ff] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Mail size={16} />
        {sending ? "Sending receipt..." : "Email receipt again"}
      </button>
      {message && (
        <p role="status" className="text-xs text-emerald-700">
          {message}
        </p>
      )}
      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
