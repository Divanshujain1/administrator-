import type { Metadata } from "next";
import Link from "next/link";
import LegalPageLayout from "@/components/LegalPageLayout";

export const metadata: Metadata = {
  title: "Terms & Conditions | PACEE",
  description:
    "Terms and Conditions for using PACEE, operated by PACEE ARENA PRIVATE LIMITED, including eligibility, bookings, payments, refunds, and account deletion.",
};

export default function TermsPage() {
  return (
    <LegalPageLayout
      title="Terms & Conditions"
      effectiveDate="30 September 2026"
      lastUpdated="1 October 2026"
      toc={[
        { id: "acceptance", label: "Acceptance of these Terms" },
        { id: "eligibility", label: "Eligibility" },
        { id: "accounts", label: "User accounts" },
        { id: "acceptable-use", label: "Acceptable use" },
        { id: "sports", label: "Sports and gameplay" },
        { id: "bookings", label: "Bookings and payments" },
        { id: "refunds", label: "Cancellation and refunds" },
        { id: "account-deletion", label: "Account deletion" },
        { id: "privacy", label: "Privacy" },
        { id: "changes", label: "Changes to these Terms" },
        { id: "contact", label: "Contact" },
      ]}
    >
      <article>
        <h2 id="acceptance" className="legal-h2">
          1. Acceptance of these Terms
        </h2>
        <p className="legal-p">
          These Terms &amp; Conditions apply to your use of Pacee (also written as PACEE), operated by PACEE ARENA
          PRIVATE LIMITED (CIN: U63122PN2026PTC258168). By creating an account or using Pacee, you agree to these Terms
          and to the{" "}
          <Link href="/privacy" className="legal-link">
            Privacy Policy
          </Link>
          .
        </p>
        <p className="legal-p">
          Registered office: Flat 9 S 123 FL 1 Anjai, Niwas Close to B Temple, Baner Gaon, Pune, Haveli, Maharashtra,
          India – 411045.
        </p>

        <h2 id="eligibility" className="legal-h2">
          2. Eligibility
        </h2>
        <p className="legal-p">The minimum age to use Pacee is 15 years.</p>
        <p className="legal-p">Users below 15 years of age are not permitted to create or use a Pacee account.</p>
        <p className="legal-p">
          Users aged 15–17 are permitted to use Pacee. There is no parental or guardian consent requirement for users
          aged 15–17 under Pacee&apos;s current product policy.
        </p>
        <p className="legal-p">You must provide accurate account information and use only an account that belongs to you.</p>

        <h2 id="accounts" className="legal-h2">
          3. User accounts
        </h2>
        <p className="legal-p">
          You are responsible for activity on your account and for keeping your login details secure. Tell us at{" "}
          <a href="mailto:info@pacee.in" className="legal-link">
            info@pacee.in
          </a>{" "}
          if you believe someone else is using your account.
        </p>
        <p className="legal-p">
          Pacee may suspend or restrict an account that is used in breach of these Terms, including accounts reported as
          belonging to a person under 15.
        </p>

        <h2 id="acceptable-use" className="legal-h2">
          4. Acceptable use
        </h2>
        <p className="legal-p">Use Pacee in a responsible way. You must not:</p>
        <ul className="legal-list">
          <li>break the law or harm other users</li>
          <li>harass, threaten, or impersonate another person</li>
          <li>use someone else&apos;s account</li>
          <li>interfere with the service or try to access data you are not allowed to access</li>
          <li>misuse matches, groups, bookings, photos, or messages</li>
        </ul>

        <h2 id="sports" className="legal-h2">
          5. Sports and gameplay
        </h2>
        <p className="legal-p">
          Pacee is a sports and gameplay platform. It helps people find players, take part in matches and groups, and
          use related booking features. You take part in sports activity at your own risk and should follow the rules of
          the venue and the session.
        </p>

        <h2 id="bookings" className="legal-h2">
          6. Bookings and payments
        </h2>
        <p className="legal-p">
          When a booking requires payment, the payment is processed by Razorpay. Pacee does not store full card numbers,
          CVV, or UPI PINs. Complete the payment details shown at checkout before you pay.
        </p>

        <h2 id="refunds" className="legal-h2">
          7. Cancellation and refunds
        </h2>
        <p className="legal-p">
          To cancel a booking or request a refund, use Contact Support. You will receive the standard support
          email/request format, verify your booking and payment details, complete any missing information, and send the
          request to{" "}
          <a href="mailto:info@pacee.in" className="legal-link">
            info@pacee.in
          </a>
          .
        </p>
        <p className="legal-p">Pacee support will review the request and process the cancellation or refund.</p>
        <p className="legal-p">
          For an approved cancellation or refund request, the full amount will be refunded. The refund will be processed
          within 1–2 days.
        </p>

        <h2 id="account-deletion" className="legal-h2">
          8. Account deletion
        </h2>
        <p className="legal-p">
          You can delete your Pacee account in the Pacee app. Open Profile, tap Delete Account, and confirm. Deletion
          happens when you confirm. There is no recovery period, and the account cannot be restored.
        </p>
        <p className="legal-p">
          Your name, email address, phone number, profile photo, sports, skill details, availability, and playing areas
          are removed. Pending play calls you sent are withdrawn, and pending ones you received are declined. You are
          signed out and cannot sign in to that account again. Where your name still appears to other people, it is
          shown as &quot;Deleted User&quot;. Pacee keeps chat messages, match history, competitive ratings, and
          notifications, because other people still need that shared activity.
        </p>
        <p className="legal-p">
          See{" "}
          <Link href="/delete-account" className="legal-link">
            Delete Account
          </Link>{" "}
          for the steps.
        </p>

        <h2 id="privacy" className="legal-h2">
          9. Privacy
        </h2>
        <p className="legal-p">
          How Pacee handles personal information is described in the{" "}
          <Link href="/privacy" className="legal-link">
            Privacy Policy
          </Link>
          .
        </p>

        <h2 id="changes" className="legal-h2">
          10. Changes to these Terms
        </h2>
        <p className="legal-p">
          We may update these Terms. The effective date and last updated date at the top of this page will change when
          an update is published. Continued use of Pacee after an update means you should review the revised Terms.
        </p>

        <h2 id="contact" className="legal-h2">
          11. Contact
        </h2>
        <p className="legal-p">
          Support, privacy, and account deletion:{" "}
          <a href="mailto:info@pacee.in" className="legal-link">
            info@pacee.in
          </a>
        </p>
        <p className="legal-p">PACEE ARENA PRIVATE LIMITED</p>
        <p className="legal-p">CIN: U63122PN2026PTC258168</p>
        <p className="legal-p">
          Flat 9 S 123 FL 1 Anjai, Niwas Close to B Temple, Baner Gaon, Pune, Haveli, Maharashtra, India – 411045
        </p>
        <p className="legal-p">These Terms are effective from 30 September 2026 and were last updated on 1 October 2026.</p>
      </article>
    </LegalPageLayout>
  );
}
