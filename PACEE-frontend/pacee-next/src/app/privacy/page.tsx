import type { Metadata } from "next";
import Link from "next/link";
import LegalPageLayout from "@/components/LegalPageLayout";

export const metadata: Metadata = {
  title: "Privacy Policy | PACEE",
  description:
    "Privacy Policy for PACEE, operated by PACEE ARENA PRIVATE LIMITED. Explains what information we collect, how we use it, and how account deletion works.",
};

export default function PrivacyPage() {
  return (
    <LegalPageLayout
      title="Privacy Policy"
      effectiveDate="30 September 2026"
      lastUpdated="1 October 2026"
      toc={[
        { id: "who-operates", label: "Who operates Pacee" },
        { id: "information-we-collect", label: "Information we collect" },
        { id: "how-we-use", label: "How we use information" },
        { id: "payments", label: "Payments" },
        { id: "account-deletion", label: "Account deletion" },
        { id: "children", label: "Children and users aged 15–17" },
        { id: "contact", label: "Contact" },
        { id: "changes", label: "Changes to this policy" },
      ]}
    >
      <article>
        <h2 id="who-operates" className="legal-h2">
          1. Who operates Pacee
        </h2>
        <p className="legal-p">
          Pacee (also written as PACEE) is a sports and gameplay platform where people find players, join matches, use
          groups, and make bookings. It is operated by PACEE ARENA PRIVATE LIMITED (CIN: U63122PN2026PTC258168).
        </p>
        <p className="legal-p">Registered office:</p>
        <p className="legal-p">
          Flat 9 S 123 FL 1 Anjai, Niwas Close to B Temple,
          <br />
          Baner Gaon, Pune, Haveli,
          <br />
          Maharashtra, India – 411045
        </p>
        <p className="legal-p">
          This policy explains what personal information Pacee may collect, how it is used, and the choices you have,
          including account deletion. By creating an account, you agree to this policy.
        </p>

        <h2 id="information-we-collect" className="legal-h2">
          2. Information we collect
        </h2>
        <p className="legal-p">Pacee collects information you provide and information created when you use the service.</p>
        <ul className="legal-list">
          <li>
            <strong>Account information.</strong> Name, email address, phone number, login details, and profile photo.
          </li>
          <li>
            <strong>Profile and sports information.</strong> Sports you play, skill information, availability, bio, and
            similar profile details you add.
          </li>
          <li>
            <strong>Location information.</strong> City, playing areas, or other location details you provide so Pacee
            can show relevant matches, groups, and venues.
          </li>
          <li>
            <strong>Activity information.</strong> Matches, groups, play activity, and bookings associated with your
            account.
          </li>
          <li>
            <strong>Photos and media.</strong> Profile and gallery images you upload.
          </li>
          <li>
            <strong>Communications and support.</strong> Messages you send to support and the details you provide in a
            cancellation, refund, or account-deletion request.
          </li>
          <li>
            <strong>Payment information.</strong> Booking and payment records needed to complete a payment. Payments are
            processed by Razorpay. Pacee does not store full card numbers, CVV, or UPI PINs.
          </li>
        </ul>

        <h2 id="how-we-use" className="legal-h2">
          3. How we use information
        </h2>
        <p className="legal-p">We use this information to:</p>
        <ul className="legal-list">
          <li>create and secure your account</li>
          <li>show and update your profile</li>
          <li>provide sports, match, group, and booking features</li>
          <li>process payments through Razorpay</li>
          <li>review cancellation and refund requests sent to support</li>
          <li>respond to support, privacy, and account-deletion requests</li>
          <li>maintain the security of the service and prevent fraud</li>
          <li>improve the service and fix problems</li>
          <li>meet legal obligations and resolve disputes</li>
        </ul>

        <h2 id="payments" className="legal-h2">
          4. Payments
        </h2>
        <p className="legal-p">
          Payments on Pacee are processed by Razorpay. Razorpay receives the payment details needed to complete the
          transaction. Pacee keeps booking and transaction records so we can provide the booking, handle support, and
          meet record-keeping needs.
        </p>

        <h2 id="account-deletion" className="legal-h2">
          5. Account deletion
        </h2>
        <p className="legal-p">
          You can delete your Pacee account in the Pacee app. Open Profile, tap Delete Account, and confirm.
        </p>
        <p className="legal-p">
          Deletion happens when you confirm. There is no recovery period, and the account cannot be restored. Your name,
          email address, phone number, profile photo, sports, skill details, availability, and playing areas are
          removed. Pending play calls you sent are withdrawn, and pending ones you received are declined. You are signed
          out and cannot sign in to that account again. Where your name still appears to other people, it is shown as
          &quot;Deleted User&quot;.
        </p>
        <p className="legal-p">
          Pacee keeps chat messages, match history, competitive ratings, and notifications, because other people still
          need that shared activity. Booking and payment records may also be kept, as described in the payments section.
        </p>
        <p className="legal-p">
          More detail is on the{" "}
          <Link href="/delete-account" className="legal-link">
            Delete Account
          </Link>{" "}
          page.
        </p>

        <h2 id="children" className="legal-h2">
          6. Children and users aged 15–17
        </h2>
        <p className="legal-p">
          Pacee is not intended for children below 15 years of age. Users under 15 are not permitted to create an
          account.
        </p>
        <p className="legal-p">
          Users aged 15–17 are allowed to use Pacee. Under Pacee&apos;s current policy, parental or guardian consent is
          not required for users aged 15–17.
        </p>
        <p className="legal-p">
          Parents or guardians who believe that a person below 15 has created an account, or whose child&apos;s
          information has been submitted to Pacee, can contact{" "}
          <a href="mailto:info@pacee.in" className="legal-link">
            info@pacee.in
          </a>
          . Pacee may take appropriate action when an underage account is reported.
        </p>

        <h2 id="contact" className="legal-h2">
          7. Contact
        </h2>
        <p className="legal-p">
          Privacy, data deletion, and support requests:{" "}
          <a href="mailto:info@pacee.in" className="legal-link">
            info@pacee.in
          </a>
        </p>
        <p className="legal-p">PACEE ARENA PRIVATE LIMITED</p>
        <p className="legal-p">CIN: U63122PN2026PTC258168</p>
        <p className="legal-p">
          Flat 9 S 123 FL 1 Anjai, Niwas Close to B Temple, Baner Gaon, Pune, Haveli, Maharashtra, India – 411045
        </p>

        <h2 id="changes" className="legal-h2">
          8. Changes to this policy
        </h2>
        <p className="legal-p">
          We may update this Privacy Policy. The effective date and last updated date at the top of this page will
          change when an update is published. Please review the policy when you use Pacee.
        </p>
        <p className="legal-p">This Privacy Policy is effective from 30 September 2026 and was last updated on 1 October 2026.</p>
        <p className="legal-p">
          Related pages:{" "}
          <Link href="/terms" className="legal-link">
            Terms &amp; Conditions
          </Link>
          {" · "}
          <Link href="/delete-account" className="legal-link">
            Delete Account
          </Link>
        </p>
      </article>
    </LegalPageLayout>
  );
}
