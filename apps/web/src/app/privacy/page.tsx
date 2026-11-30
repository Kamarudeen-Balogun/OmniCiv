import type { Metadata } from "next";
import { LegalPage, LSection, LP, LUL, PH } from "@/components/site/LegalPage";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "OmniCiv Privacy Policy (template) — what data OmniCiv collects, how it is used, and your choices.",
  alternates: { canonical: "/privacy" },
  robots: { index: false, follow: true },
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      kind="Privacy Policy"
      intro={
        <>
          This Privacy Policy describes how <PH>ENTITY</PH> (&ldquo;we&rdquo;) collects, uses, and
          protects information when you use the OmniCiv platform (the &ldquo;Service&rdquo;). It is
          written to be plain and specific about the data the Service actually handles.
        </>
      }
    >
      <LSection n={1} title="Information we collect">
        <LUL
          items={[
            <>
              <strong className="font-semibold text-text">Account information</strong> — your name,
              email address, and role, provided when you sign up.
            </>,
            <>
              <strong className="font-semibold text-text">Workspace &amp; content</strong> — the
              projects, analysis inputs, computed results, and reports you create.
            </>,
            <>
              <strong className="font-semibold text-text">Learning activity</strong> — courses you
              start and tests you take, to track your progress.
            </>,
            <>
              <strong className="font-semibold text-text">Technical data</strong> — standard
              server logs (e.g. IP address, request metadata) needed to operate and secure the
              Service.
            </>,
          ]}
        />
      </LSection>

      <LSection n={2} title="How we use information">
        <LUL
          items={[
            "To provide the Service — store your projects, run computations, and generate your reports.",
            "To authenticate you and keep your account and data secure.",
            "To operate, maintain, debug, and improve the Service.",
            "To communicate with you about your account or important changes to the Service.",
          ]}
        />
        <LP>
          We do <strong className="font-semibold text-text">not</strong> sell your personal
          information, and we do not use the contents of your analyses to train machine-learning
          models.
        </LP>
      </LSection>

      <LSection n={3} title="How your data is isolated">
        <LP>
          Your data is scoped to your workspace and enforced at the database with row-level security,
          so other users cannot read your projects. Content leaves your workspace only when you
          explicitly create a read-only share link for a specific report; those links are unguessable
          and are not indexed by search engines.
        </LP>
      </LSection>

      <LSection n={4} title="Service providers">
        <LP>
          We rely on third-party infrastructure providers to operate the Service, which may process
          data on our behalf under their own terms, including:
        </LP>
        <LUL
          items={[
            <>Cloud database &amp; authentication — <PH>PROVIDER</PH>.</>,
            <>Application &amp; compute hosting — <PH>PROVIDER</PH>.</>,
            <>File storage — <PH>PROVIDER</PH>.</>,
          ]}
        />
        <LP>We share only what is necessary for these providers to perform their function.</LP>
      </LSection>

      <LSection n={5} title="Data retention">
        <LP>
          We retain your account and content for as long as your account is active. You can delete
          individual analyses, stages, and entire projects at any time from within the Service. When
          you delete your account, we delete or anonymize associated personal data within a
          reasonable period, except where retention is required by law.
        </LP>
      </LSection>

      <LSection n={6} title="Your rights & choices">
        <LUL
          items={[
            "Access, correct, or delete your content from within the Service.",
            "Request a copy or deletion of your personal data by contacting us.",
            "Depending on your location, you may have additional rights under applicable data-protection law.",
          ]}
        />
        <LP>
          To exercise these rights, contact <a href="mailto:kamarudeen@codeflowx.dev" className="font-medium text-primary underline decoration-primary/30 underline-offset-2 hover:decoration-primary">kamarudeen@codeflowx.dev</a>.
        </LP>
      </LSection>

      <LSection n={7} title="Security">
        <LP>
          We use industry-standard measures — encrypted transport, authentication, and database-level
          access controls — to protect your data. No system is perfectly secure, so we cannot
          guarantee absolute security.
        </LP>
      </LSection>

      <LSection n={8} title="Children's privacy">
        <LP>
          The Service is not directed to children under <PH>AGE</PH>, and we do not knowingly collect
          personal information from them.
        </LP>
      </LSection>

      <LSection n={9} title="International users">
        <LP>
          Your information may be processed in countries other than your own. Where required, we take
          steps to ensure appropriate safeguards for cross-border transfers.
        </LP>
      </LSection>

      <LSection n={10} title="Changes to this policy">
        <LP>
          We may update this Privacy Policy from time to time. Material changes will be posted here
          with a revised effective date.
        </LP>
      </LSection>
    </LegalPage>
  );
}
