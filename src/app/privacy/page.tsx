import type { Metadata } from "next";
import { getEmailLink, siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "EXSi Technologies student privacy policy and data protection guidelines.",
};

export default function PrivacyPage() {
  return (
    <div className="bg-white text-[#14243a] min-h-screen">
      <section
        className="py-14 text-white"
        style={{
          background: "linear-gradient(125deg, #06152b 0%, #0a294c 58%, #073b68 100%)",
        }}
      >
        <div className="w-[min(900px,calc(100%-32px))] mx-auto">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white">Privacy Policy</h1>
          <p className="text-xs text-slate-300 mt-2">Last updated: December 2026</p>
        </div>
      </section>

      <div className="w-[min(900px,calc(100%-32px))] mx-auto py-12 space-y-8 text-sm text-slate-700 leading-relaxed">
        <section className="bg-[#f8fafc] rounded-2xl p-6 border border-[#e2e8f0]">
          <h2 className="text-base font-bold text-[#071a33] mb-2">1. Information We Collect</h2>
          <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">
            When you register for a course, submit feedback, or request a project quote, we collect the details you provide, such as your name, email address, phone number, college, year of study, and message. Course payments are processed by Razorpay. Payment details such as card numbers, UPI PINs, and banking credentials are entered with Razorpay and are not collected by EXSi. We may receive payment status, transaction references, and payment method details needed to confirm enrolment and provide support.
          </p>
        </section>

        <section className="bg-[#f8fafc] rounded-2xl p-6 border border-[#e2e8f0]">
          <h2 className="text-base font-bold text-[#071a33] mb-2">2. How We Use Student Data</h2>
          <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">
            We use your details to manage course registration, verify payments, communicate about your course, provide access to learning sessions and materials, issue receipts or certificates, and respond to support requests. We do not sell personal information. We share only the information needed with service providers that support payment processing, authentication, hosting, and communication.
          </p>
        </section>

        <section className="bg-[#f8fafc] rounded-2xl p-6 border border-[#e2e8f0]">
          <h2 className="text-base font-bold text-[#071a33] mb-2">3. Data Protection and Retention</h2>
          <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">
            We use reasonable safeguards to protect personal information and limit access to people who need it to provide our services. We retain information for as long as needed to manage enrolment, provide support, and meet applicable legal and accounting obligations. You may contact us to request access to or correction of your personal information, subject to those obligations.
          </p>
        </section>

        <section className="bg-[#f8fafc] rounded-2xl p-6 border border-[#e2e8f0]">
          <h2 className="text-base font-bold text-[#071a33] mb-2">4. Contact For Privacy Requests</h2>
          <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">
            If you have questions regarding your data or wish to update your records, please contact us at{" "}
            <a
              href={getEmailLink("Privacy request for EXSi Technologies")}
              className="text-[#0878d1] font-semibold hover:underline"
            >
              {siteConfig.email}
            </a>.
          </p>
        </section>
      </div>
    </div>
  );
}
