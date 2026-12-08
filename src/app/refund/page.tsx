import type { Metadata } from "next";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Refund Policy",
  description: "EXSi Technologies refund and cancellation terms.",
};

export default function RefundPage() {
  return (
    <div className="bg-white text-[#14243a] min-h-screen">
      <section
        className="py-14 text-white"
        style={{
          background: "linear-gradient(125deg, #06152b 0%, #0a294c 58%, #073b68 100%)",
        }}
      >
        <div className="w-[min(900px,calc(100%-32px))] mx-auto">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white">Refund Policy</h1>
          <p className="text-xs text-slate-300 mt-2">Last updated: December 2026</p>
        </div>
      </section>

      <div className="w-[min(900px,calc(100%-32px))] mx-auto py-12 space-y-8 text-sm text-slate-700 leading-relaxed">
        <section className="bg-[#f8fafc] rounded-2xl p-6 border border-[#e2e8f0]">
          <h2 className="text-base font-bold text-[#071a33] mb-2">1. Online Fee Payment</h2>
          <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">
            Course fees are paid online through Razorpay using the payment methods shown at checkout. EXSi confirms enrolment after successful payment verification. Keep your Razorpay confirmation and EXSi receipt as proof of payment. If a payment is debited but checkout does not confirm it, contact us with the transaction reference before attempting payment again.
          </p>
        </section>

        <section className="bg-[#f8fafc] rounded-2xl p-6 border border-[#e2e8f0]">
          <h2 className="text-base font-bold text-[#071a33] mb-2">2. Cancellation Prior to Batch Start</h2>
          <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">
            If an enrolled student requests cancellation at least 48 hours before the first scheduled live lecture, the fee paid is eligible for a full refund. Once approved, EXSi will initiate the refund through Razorpay to the original payment method. Refund processing is generally completed within 5–7 business days; the time for the credit to appear may depend on the bank or payment provider.
          </p>
        </section>

        <section className="bg-[#f8fafc] rounded-2xl p-6 border border-[#e2e8f0]">
          <h2 className="text-base font-bold text-[#071a33] mb-2">3. Post-Commencement Policy</h2>
          <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">
            Once live lectures have commenced and private classroom links are issued, tuition payments are non-refundable. Students with genuine medical or academic emergencies may request a seat transfer to the next available batch. Contact EXSi with your registered email and payment reference to request a cancellation, refund, or transfer.
          </p>
        </section>
      </div>
    </div>
  );
}
