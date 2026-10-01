import type { Metadata } from "next";
import Link from "next/link";
import LegalPageLayout from "@/components/LegalPageLayout";

export const metadata: Metadata = {
  title: "Delete Account | PACEE",
  description:
    "How to delete your Pacee account in the app, what personal information is removed, and what shared activity is kept.",
};

export default function DeleteAccountPage() {
  return (
    <LegalPageLayout
      title="Delete Account"
      effectiveDate="30 September 2026"
      lastUpdated="1 October 2026"
      toc={[
        { id: "how-to-delete", label: "How to delete your account" },
        { id: "what-is-removed", label: "What is removed" },
        { id: "what-is-kept", label: "What is kept" },
        { id: "after-deletion", label: "After deletion" },
        { id: "help", label: "Need help" },
      ]}
    >
      <article>
        <p className="legal-p">
          App: Pacee. Developer: PACEE ARENA PRIVATE LIMITED. This page explains how to delete your account in the Pacee
          app. It does not delete your account by itself.
        </p>

        <h2 id="how-to-delete" className="legal-h2">
          How to delete your account
        </h2>
        <p className="legal-p">
          In the Pacee app, open Profile, tap Delete Account, and confirm. Your account is deleted when that confirmation
          succeeds.
        </p>

        <h2 id="what-is-removed" className="legal-h2">
          What is removed
        </h2>
        <p className="legal-p">When you confirm, Pacee removes these personal details immediately:</p>
        <ul className="legal-list">
          <li>your name, email address, and phone number</li>
          <li>your profile photo</li>
          <li>your sports, skill details, availability, and playing areas</li>
        </ul>
        <p className="legal-p">Pending play calls you sent are withdrawn. Pending play calls you received are declined.</p>
        <p className="legal-p">
          You are signed out, and you cannot sign in to that account again. Where your name still appears to other
          people, it is shown as &quot;Deleted User&quot;.
        </p>

        <h2 id="what-is-kept" className="legal-h2">
          What is kept
        </h2>
        <p className="legal-p">
          Pacee keeps chat messages, match history, competitive ratings, and notifications, because other people still
          need that shared activity. Booking and payment records may also be kept, as described in the{" "}
          <Link href="/privacy" className="legal-link">
            Privacy Policy
          </Link>
          .
        </p>

        <h2 id="after-deletion" className="legal-h2">
          After deletion
        </h2>
        <p className="legal-p">There is no recovery period. After you confirm, the account cannot be restored.</p>

        <h2 id="help" className="legal-h2">
          Need help
        </h2>
        <p className="legal-p">
          If you need assistance with the deletion process, contact{" "}
          <a href="mailto:info@pacee.in" className="legal-link">
            info@pacee.in
          </a>
          .
        </p>
        <p className="legal-p">PACEE ARENA PRIVATE LIMITED</p>
        <p className="legal-p">CIN: U63122PN2026PTC258168</p>
        <p className="legal-p">
          Flat 9 S 123 FL 1 Anjai, Niwas Close to B Temple, Baner Gaon, Pune, Haveli, Maharashtra, India – 411045
        </p>
        <p className="legal-p">
          Related pages:{" "}
          <Link href="/privacy" className="legal-link">
            Privacy Policy
          </Link>
          {" · "}
          <Link href="/terms" className="legal-link">
            Terms &amp; Conditions
          </Link>
        </p>
      </article>
    </LegalPageLayout>
  );
}
