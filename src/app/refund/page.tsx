import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Payment, Cancellation and Refund Policy",
  description: "EXSI Technologies payment, cancellation, and refund terms.",
};

const sectionClass = "rounded-2xl border border-[#e2e8f0] bg-[#f8fafc] p-6";
const headingClass = "mb-3 text-lg font-bold text-[#071a33]";
const paragraphClass = "text-sm leading-7 text-slate-600";

export default function RefundPage() {
  return (
    <div className="min-h-screen bg-white text-[#14243a]">
      <section
        className="py-14 text-white"
        style={{
          background: "linear-gradient(125deg, #06152b 0%, #0a294c 58%, #073b68 100%)",
        }}
      >
        <div className="mx-auto w-[min(900px,calc(100%-32px))]">
          <h1 className="text-3xl font-extrabold text-white sm:text-4xl">
            Payment, Cancellation and Refund Policy
          </h1>
          <p className="mt-2 text-xs text-slate-300">Last updated: December 2026</p>
        </div>
      </section>

      <div className="mx-auto w-[min(900px,calc(100%-32px))] space-y-5 py-12">
        <section className={sectionClass}>
          <h2 className={headingClass}>1. Course Fee Payment and Enrolment</h2>
          <p className={paragraphClass}>
            Course fees must be paid through the payment methods made available by EXSI Technologies.
            Enrolment is confirmed only after successful payment verification and confirmation from EXSI.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            Students are advised to retain their payment confirmation, transaction reference and EXSI payment
            receipt for future reference.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            If an amount is debited but the payment status is not confirmed, students should contact EXSI with
            the transaction reference before attempting another payment.
          </p>
        </section>

        <section className={sectionClass}>
          <h2 className={headingClass}>2. Cancellation Before Batch Commencement</h2>
          <ul className={`list-disc space-y-2 pl-5 ${paragraphClass}`}>
            <li>
              Cancellation requests received at least 7 calendar days before the scheduled batch commencement
              date are eligible for a full refund.
            </li>
            <li>
              Cancellation requests received less than 7 calendar days before the batch commencement date are
              not eligible for a refund in cases of voluntary withdrawal.
            </li>
            <li>
              Where permitted and subject to availability, EXSI may offer a one-time transfer to a future batch
              instead of a refund.
            </li>
          </ul>
          <p className={`mt-3 ${paragraphClass}`}>
            The applicable batch commencement date will be communicated to students before enrolment.
          </p>
        </section>

        <section className={sectionClass}>
          <h2 className={headingClass}>3. Cancellation After Batch Commencement</h2>
          <p className={paragraphClass}>
            Once the course has commenced, tuition fees are generally non-refundable in cases of voluntary
            withdrawal, non-attendance, change of personal plans or inability to continue the course.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            Students are expected to review the course details, syllabus, schedule and other relevant
            information before completing their registration.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            No refund will ordinarily be provided for missed lectures or failure to utilise the course facilities.
          </p>
        </section>

        <section className={sectionClass}>
          <h2 className={headingClass}>4. Medical or Exceptional Circumstances</h2>
          <p className={paragraphClass}>
            Students facing genuine medical emergencies or unavoidable academic circumstances may submit a
            written request to EXSI for consideration.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            Depending on the circumstances and availability, EXSI may permit a one-time transfer to a future batch.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            Such requests will be reviewed individually and are not automatically approved.
          </p>
        </section>

        <section className={sectionClass}>
          <h2 className={headingClass}>5. Cancellation or Changes by EXSI</h2>
          <p className={paragraphClass}>
            If EXSI cancels a batch or is unable to deliver the advertised course, students will be offered the
            choice of:
          </p>
          <ul className={`mt-3 list-disc space-y-2 pl-5 ${paragraphClass}`}>
            <li>A full refund of the course fee paid; or</li>
            <li>Transfer to another available batch, with the student&apos;s consent.</li>
          </ul>
          <p className={`mt-3 ${paragraphClass}`}>
            If there are significant changes to the advertised course or schedule that materially affect the agreed
            service, students may contact EXSI to discuss an appropriate resolution.
          </p>
        </section>

        <section className={sectionClass}>
          <h2 className={headingClass}>6. Duplicate Payments and Failed Transactions</h2>
          <p className={paragraphClass}>
            If a student makes a duplicate payment or an amount is debited without successful enrolment
            confirmation, EXSI will verify the transaction and arrange the applicable refund or payment correction.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            Students must provide the relevant transaction reference and payment details for verification.
          </p>
        </section>

        <section className={sectionClass}>
          <h2 className={headingClass}>7. Refund Processing</h2>
          <p className={paragraphClass}>Approved refunds will ordinarily be initiated within 7 business days of approval.</p>
          <p className={`mt-3 ${paragraphClass}`}>
            Refunds will be returned through the original payment method wherever possible. The time taken for the
            amount to appear in the student&apos;s account may depend on the bank or payment service provider.
          </p>
        </section>

        <section className={sectionClass}>
          <h2 className={headingClass}>8. Contact and Support</h2>
          <p className={paragraphClass}>
            For cancellation requests, refund enquiries or payment-related issues, students may contact EXSI
            Technologies through the official contact details published on the website.
          </p>
        </section>

        <p className={paragraphClass}>
          By completing enrolment, students acknowledge that they have read and agreed to the applicable course
          payment, cancellation and refund terms.
        </p>
        <p className={paragraphClass}>
          This policy is subject to applicable consumer protection laws and other statutory rights.
        </p>
      </div>
    </div>
  );
}
