import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "EXSi Technologies privacy policy and information handling practices.",
};

const sectionClass = "rounded-2xl border border-[#e2e8f0] bg-[#f8fafc] p-6";
const headingClass = "mb-3 text-lg font-bold text-[#071a33]";
const subheadingClass = "mb-2 mt-5 text-base font-semibold text-[#173456]";
const paragraphClass = "text-sm leading-7 text-slate-600";
const listClass = `list-disc space-y-2 pl-5 ${paragraphClass}`;

export default function PrivacyPage() {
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
            EXSi Technologies – Privacy Policy
          </h1>
          <p className="mt-2 text-xs text-slate-300">Effective Date: 10-12-2026</p>
          <p className="mt-1 text-xs text-slate-300">Last Updated: 10-12-2026</p>
        </div>
      </section>

      <div className="mx-auto w-[min(900px,calc(100%-32px))] space-y-5 py-12">
        <p className={paragraphClass}>
          EXSi Technologies (&quot;EXSi&quot;, &quot;we&quot;, &quot;our&quot;, or &quot;us&quot;) respects your privacy and is
          committed to protecting the personal information of students, visitors, and users of our website.
        </p>
        <p className={paragraphClass}>
          This Privacy Policy explains how we collect, use, store, process, and protect your information when
          you visit our website, register for a course, make a payment, or use our learning services.
        </p>
        <p className={paragraphClass}>
          By using our website or registering for our courses, you acknowledge that you have read and
          understood this Privacy Policy.
        </p>

        <section className={sectionClass}>
          <h2 className={headingClass}>1. Information We Collect</h2>
          <p className={paragraphClass}>We may collect the following categories of information:</p>

          <h3 className={subheadingClass}>1.1 Personal Information</h3>
          <p className={paragraphClass}>When you register on our website or enrol in a course, we may collect:</p>
          <ul className={`mt-2 ${listClass}`}>
            <li>Full name</li>
            <li>Email address</li>
            <li>Mobile number</li>
            <li>Educational background or qualification</li>
            <li>Other information you voluntarily provide through registration forms</li>
          </ul>

          <h3 className={subheadingClass}>1.2 Account Information</h3>
          <p className={paragraphClass}>When you create an account on our website, we may collect and maintain:</p>
          <ul className={`mt-2 ${listClass}`}>
            <li>Login credentials and authentication-related information</li>
            <li>Account and registration details</li>
            <li>Course enrolment information</li>
            <li>Learning progress and participation records</li>
          </ul>
          <p className={`mt-3 ${paragraphClass}`}>
            Passwords are handled through our authentication service and are not intended to be stored as
            readable text by EXSi.
          </p>

          <h3 className={subheadingClass}>1.3 Payment Information</h3>
          <p className={paragraphClass}>When you make a course payment, we may collect transaction-related information such as:</p>
          <ul className={`mt-2 ${listClass}`}>
            <li>Payment amount</li>
            <li>Transaction reference or payment ID</li>
            <li>Payment date and status</li>
            <li>Course and enrolment details associated with the payment</li>
          </ul>
          <p className={`mt-3 ${paragraphClass}`}>
            Payments may be processed through third-party payment service providers or supported bank-transfer
            methods.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            We do not intentionally collect or store your complete card details, CVV, UPI PIN, banking
            passwords, or OTPs. Such sensitive payment credentials should only be entered through the relevant
            authorised payment service.
          </p>

          <h3 className={subheadingClass}>1.4 Technical and Usage Information</h3>
          <p className={paragraphClass}>When you visit our website, certain technical information may be collected, including:</p>
          <ul className={`mt-2 ${listClass}`}>
            <li>IP address</li>
            <li>Browser type and version</li>
            <li>Device and operating system information</li>
            <li>Website usage and interaction information</li>
            <li>Cookies or similar technologies, where applicable</li>
          </ul>
        </section>

        <section className={sectionClass}>
          <h2 className={headingClass}>2. How We Use Your Information</h2>
          <p className={paragraphClass}>We may use the collected information for the following purposes:</p>
          <ul className={`mt-3 ${listClass}`}>
            <li>To create and manage student accounts</li>
            <li>To process course registrations and enrolments</li>
            <li>To verify payments and maintain transaction records</li>
            <li>To provide access to courses, learning materials, and student dashboards</li>
            <li>To communicate course schedules, announcements, updates, and important notices</li>
            <li>To respond to enquiries and provide student support</li>
            <li>To monitor course participation and learning progress</li>
            <li>To improve our website, services, and learning experience</li>
            <li>To prevent fraudulent activities, unauthorised access, and misuse of our services</li>
            <li>To comply with applicable legal and regulatory requirements</li>
          </ul>
          <p className={`mt-3 ${paragraphClass}`}>
            We will not use your personal information for unrelated purposes without an appropriate legal basis
            or consent where required.
          </p>
        </section>

        <section className={sectionClass}>
          <h2 className={headingClass}>3. Sharing of Information</h2>
          <p className={paragraphClass}>
            EXSi Technologies does not sell or rent students&apos; personal information to third parties.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            However, we may share relevant information with trusted third-party service providers when necessary
            to operate our services, including:
          </p>
          <ul className={`mt-3 ${listClass}`}>
            <li><strong>Authentication and database services:</strong> To manage student accounts, registrations, and course information.</li>
            <li><strong>Payment service providers:</strong> To process and verify course payments.</li>
            <li><strong>Communication services:</strong> To send course-related emails, notifications, and updates.</li>
            <li><strong>Website hosting and technical service providers:</strong> To host, maintain, secure, and improve our website.</li>
          </ul>
          <p className={`mt-3 ${paragraphClass}`}>
            These providers may process information according to their own privacy policies and applicable
            contractual or legal obligations.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            We may also disclose information when required by law, a valid legal request, or to protect our legal
            rights and the security of our users.
          </p>
        </section>

        <section className={sectionClass}>
          <h2 className={headingClass}>4. Data Storage and Security</h2>
          <p className={paragraphClass}>
            We take reasonable technical and organisational measures to protect personal information against
            unauthorised access, alteration, disclosure, loss, or misuse.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            Student information may be stored using secure database, authentication, hosting, and other
            technology service providers.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            Access to student information is restricted to authorised personnel who need it for legitimate
            business and educational purposes.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            Although we take reasonable precautions, no online platform or electronic storage system can
            guarantee absolute security.
          </p>
        </section>

        <section className={sectionClass}>
          <h2 className={headingClass}>5. Data Retention</h2>
          <p className={paragraphClass}>We retain personal information only for as long as reasonably necessary to fulfil the purposes described in this policy, including:</p>
          <ul className={`mt-3 ${listClass}`}>
            <li>Maintaining student accounts and course access</li>
            <li>Providing educational services and support</li>
            <li>Maintaining payment and transaction records</li>
            <li>Resolving disputes and handling enquiries</li>
            <li>Meeting applicable legal, accounting, and regulatory obligations</li>
          </ul>
          <p className={`mt-3 ${paragraphClass}`}>
            When information is no longer required, we will take reasonable steps to delete it or anonymise it,
            subject to applicable legal retention requirements and legitimate business needs.
          </p>
        </section>

        <section className={sectionClass}>
          <h2 className={headingClass}>6. Cookies and Similar Technologies</h2>
          <p className={paragraphClass}>Our website may use cookies or similar technologies to:</p>
          <ul className={`mt-3 ${listClass}`}>
            <li>Support essential website functionality</li>
            <li>Maintain user sessions and authentication</li>
            <li>Improve website performance and usability</li>
            <li>Understand website usage, where applicable</li>
          </ul>
          <p className={`mt-3 ${paragraphClass}`}>
            You may be able to control cookies through your browser settings. Disabling certain cookies may
            affect some website features, including login or account functionality.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            Where required by applicable law, we will seek consent before using non-essential cookies or similar
            technologies.
          </p>
        </section>

        <section className={sectionClass}>
          <h2 className={headingClass}>7. Student Rights and Choices</h2>
          <p className={paragraphClass}>Subject to applicable laws, you may have the right to:</p>
          <ul className={`mt-3 ${listClass}`}>
            <li>Request access to the personal information we hold about you</li>
            <li>Request correction of inaccurate or incomplete information</li>
            <li>Request deletion of your personal information where legally permissible</li>
            <li>Withdraw consent where processing is based on consent</li>
            <li>Raise concerns or complaints regarding the handling of your personal information</li>
          </ul>
          <p className={`mt-3 ${paragraphClass}`}>
            Certain information may need to be retained for legal, accounting, security, or legitimate business
            purposes even after an account deletion request.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            To exercise these rights, please contact us using the details provided in the Contact Information
            section.
          </p>
        </section>

        <section className={sectionClass}>
          <h2 className={headingClass}>8. Third-Party Websites and Services</h2>
          <p className={paragraphClass}>
            Our website may contain links to third-party websites, platforms, or services.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            EXSi Technologies is not responsible for the privacy practices, content, or security of external
            websites. We encourage users to review the privacy policies of those third-party services before
            providing personal information.
          </p>
        </section>

        <section className={sectionClass}>
          <h2 className={headingClass}>9. Children&apos;s Privacy</h2>
          <p className={paragraphClass}>
            Our services are intended for individuals who can legally register for and participate in the
            relevant courses.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            If a participant is below the age of 18, registration and participation should take place with the
            involvement and consent of a parent or legal guardian, wherever required by applicable law.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            We do not knowingly collect children&apos;s personal information in violation of applicable legal
            requirements. If we become aware that information has been collected unlawfully, we will take
            appropriate steps to address it.
          </p>
        </section>

        <section className={sectionClass}>
          <h2 className={headingClass}>10. Changes to This Privacy Policy</h2>
          <p className={paragraphClass}>
            We may update this Privacy Policy from time to time to reflect changes in our services, technology,
            legal requirements, or business practices.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>
            Any revised version will be published on our website with an updated &quot;Last Updated&quot; date.
          </p>
          <p className={`mt-3 ${paragraphClass}`}>We encourage users to review this page periodically.</p>
        </section>

        <section className={sectionClass}>
          <h2 className={headingClass}>11. Contact Information</h2>
          <p className={paragraphClass}>
            If you have questions, concerns, or requests regarding this Privacy Policy or the handling of your
            personal information, please contact us:
          </p>
          <address className={`mt-3 not-italic ${paragraphClass}`}>
            <strong className="text-[#173456]">EXSi Technologies</strong>
            <br />
            Website:{" "}
            <a href="https://exsitechnologies.com" className="font-semibold text-[#0878d1] hover:underline">
              https://exsitechnologies.com
            </a>
            <br />
            Email:{" "}
            <a href="mailto:hello@exsitechnologies.com" className="font-semibold text-[#0878d1] hover:underline">
              hello@exsitechnologies.com
            </a>
          </address>
          <p className={`mt-3 ${paragraphClass}`}>
            We will make reasonable efforts to respond to privacy-related requests within a reasonable period.
          </p>
        </section>
      </div>
    </div>
  );
}
