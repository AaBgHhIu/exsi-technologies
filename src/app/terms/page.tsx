import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms and Conditions",
  description: "EXSI Technologies terms and conditions for courses and educational services.",
};

const sectionClass = "rounded-2xl border border-[#e2e8f0] bg-[#f8fafc] p-6";
const headingClass = "mb-3 text-lg font-bold text-[#071a33]";
const paragraphClass = "text-sm leading-7 text-slate-600";
const listClass = `list-disc space-y-2 pl-5 ${paragraphClass}`;

export default function TermsPage() {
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
            EXSI Technologies – Terms and Conditions
          </h1>
          <p className="mt-2 text-xs text-slate-300">Last updated: December 2026</p>
        </div>
      </section>

      <div className="mx-auto w-[min(900px,calc(100%-32px))] space-y-5 py-12">
        <section className={sectionClass}>
          <h2 className={headingClass}>1. Course Registration and Payment</h2>
          <p className={paragraphClass}>
            Course fees and relevant course details are displayed before registration and payment.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            Payments may be made through the payment methods made available by EXSI Technologies, including
            supported online payment services and bank transfer facilities.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            A student&apos;s course seat is confirmed only after the payment has been successfully received and
            verified by EXSI Technologies. Starting a registration process or initiating a payment transaction
            does not, by itself, guarantee enrolment.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            Students are responsible for providing accurate registration and payment information. Payment
            confirmations and receipts should be retained for future reference.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            If a payment is debited but enrolment is not confirmed, students should contact EXSI with the
            relevant transaction reference for verification.
          </p>
        </section>

        <section className={sectionClass}>
          <h2 className={headingClass}>2. Course Participation and Student Responsibilities</h2>
          <p className={paragraphClass}>
            Students must provide accurate registration details and use their own registered accounts to access
            EXSI course services.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            Course schedules, delivery methods, access instructions and other relevant information will be
            communicated to enrolled students through the official communication channels of EXSI Technologies.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>Students are expected to:</p>
          <ul className={`mt-2 ${listClass}`}>
            <li>Participate in course activities and learning sessions responsibly.</li>
            <li>Maintain respectful and professional conduct during lectures and interactions.</li>
            <li>Complete learning activities and project work independently or as instructed.</li>
            <li>Keep their account credentials confidential.</li>
            <li>Avoid sharing private classroom links, account access or course materials with unauthorised individuals.</li>
          </ul>
          <p className={`mt-3 ${paragraphClass}`}>
            Course enrolment is personal and non-transferable. EXSI reserves the right to restrict or suspend
            access in cases of unauthorised account sharing, misuse of course materials or serious misconduct,
            subject to applicable law and the circumstances of the case.
          </p>
        </section>

        <section className={sectionClass}>
          <h2 className={headingClass}>3. Intellectual Property and Course Materials</h2>
          <p className={paragraphClass}>
            All course materials provided by EXSI Technologies, including curriculum content, presentations,
            lecture notes, instructional documents, exercise specifications, recordings (where provided) and
            other learning resources, are owned by EXSI Technologies or their respective rights holders.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            Students are granted a limited, personal, non-exclusive and non-transferable right to use these
            materials solely for their own educational purposes during the applicable course access period.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            Students must not reproduce, redistribute, publish, sell, commercially exploit or share EXSI course
            materials with unauthorised individuals without prior written permission.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            Students retain ownership of their original capstone designs, project code and other original work,
            subject to any applicable third-party intellectual property rights, licences and components used in
            those projects.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            EXSI Technologies does not claim ownership of students&apos; independently created work merely because
            it was developed as part of an EXSI course.
          </p>
        </section>

        <section className={sectionClass}>
          <h2 className={headingClass}>4. Course Schedule and Delivery</h2>
          <p className={paragraphClass}>
            EXSI Technologies will make reasonable efforts to deliver courses according to the published
            schedule and course description.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            However, EXSI may make reasonable changes to lecture timings, session arrangements, instructors or
            delivery schedules when necessary.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            Students will be informed of significant changes through the official communication channels.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            If EXSI cancels a batch or is unable to deliver the advertised course, the applicable options will
            be handled in accordance with the EXSI Refund and Cancellation Policy.
          </p>
        </section>

        <section className={sectionClass}>
          <h2 className={headingClass}>5. Student Conduct and Acceptable Use</h2>
          <p className={paragraphClass}>
            Students must use EXSI&apos;s website, learning platform and course facilities responsibly.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>The following activities are prohibited:</p>
          <ul className={`mt-2 ${listClass}`}>
            <li>Sharing or distributing course materials without authorisation.</li>
            <li>Attempting to access another student&apos;s account or private information.</li>
            <li>Disrupting online lectures or learning activities.</li>
            <li>Uploading malicious software or attempting to compromise EXSI&apos;s website or systems.</li>
            <li>Misrepresenting oneself as another student or EXSI representative.</li>
            <li>Using EXSI&apos;s platform for unlawful, fraudulent or unauthorised activities.</li>
          </ul>
          <p className={`mt-3 ${paragraphClass}`}>
            EXSI Technologies may investigate reported violations and take reasonable action, including
            restricting access or suspending an account where appropriate.
          </p>
        </section>

        <section className={sectionClass}>
          <h2 className={headingClass}>6. Course Completion and Learning Outcomes</h2>
          <p className={paragraphClass}>
            EXSI Technologies aims to provide practical, structured and industry-oriented technical learning
            experiences.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            Course completion, participation or certification does not guarantee employment, internships,
            placement, professional accreditation or any specific career outcome.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            Students&apos; learning progress and outcomes depend on their participation, practice, effort and
            individual capabilities.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            Any certificate issued by EXSI will be subject to the applicable course completion and assessment
            requirements communicated to students.
          </p>
        </section>

        <section className={sectionClass}>
          <h2 className={headingClass}>7. Refunds and Cancellation</h2>
          <p className={paragraphClass}>
            Refund eligibility, cancellation deadlines, transfer conditions and refund processing procedures
            are governed by the separate EXSI Refund and Cancellation Policy published on the website.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            Students are advised to review that policy before completing course registration and payment.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            Nothing in these Terms and Conditions is intended to exclude any rights or remedies available to
            students under applicable consumer protection laws.
          </p>
        </section>

        <section className={sectionClass}>
          <h2 className={headingClass}>8. Website Availability and Technical Requirements</h2>
          <p className={paragraphClass}>
            EXSI Technologies will make reasonable efforts to maintain the availability of its website and
            online learning facilities.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            Temporary interruptions may occur due to maintenance, technical issues, network failures or
            circumstances beyond EXSI&apos;s reasonable control.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            Students are responsible for maintaining suitable internet connectivity, compatible devices and the
            basic technical requirements necessary to participate in online learning activities.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            EXSI will make reasonable efforts to communicate significant service interruptions and provide
            appropriate support.
          </p>
        </section>

        <section className={sectionClass}>
          <h2 className={headingClass}>9. Privacy and Personal Information</h2>
          <p className={paragraphClass}>
            Student information collected during registration and course participation will be handled in
            accordance with the EXSI Privacy Policy.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            Students are encouraged to review the Privacy Policy to understand how their personal information
            is collected, used, stored and protected.
          </p>
        </section>

        <section className={sectionClass}>
          <h2 className={headingClass}>10. Changes to These Terms</h2>
          <p className={paragraphClass}>
            EXSI Technologies may update these Terms and Conditions when necessary to reflect changes in its
            services, course delivery arrangements or applicable legal requirements.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            Updated versions will be published on the official EXSI Technologies website, together with the
            applicable effective date.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            Material changes affecting existing enrolments will be communicated through appropriate channels
            where necessary.
          </p>
        </section>

        <section className={sectionClass}>
          <h2 className={headingClass}>11. Applicable Laws and Dispute Resolution</h2>
          <p className={paragraphClass}>
            These Terms and Conditions are governed by the laws applicable in India.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            Any concerns or disputes relating to EXSI&apos;s courses or services should first be communicated to
            EXSI Technologies through its official contact channels for an opportunity to resolve the matter.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            Nothing in this section limits any statutory rights or remedies available to students under
            applicable Indian law.
          </p>
        </section>

        <section className={sectionClass}>
          <h2 className={headingClass}>12. Contact Information</h2>
          <p className={paragraphClass}>
            For questions, clarifications or concerns relating to these Terms and Conditions, students may
            contact EXSI Technologies through the official contact details published on the website.
          </p>
        </section>

        <p className={paragraphClass}>
          By registering for a course and proceeding with enrolment, students acknowledge that they have been
          given an opportunity to review these Terms and Conditions and agree to the applicable terms.
        </p>
      </div>
    </div>
  );
}
