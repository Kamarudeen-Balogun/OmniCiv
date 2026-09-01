import type { Metadata } from "next";
import { LegalPage, LSection, LP, LUL, PH } from "@/components/site/LegalPage";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "OmniCiv Terms of Service (template) — the terms under which the OmniCiv platform is offered.",
  alternates: { canonical: "/terms" },
  robots: { index: false, follow: true },
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      kind="Terms of Service"
      intro={
        <>
          These Terms of Service (&ldquo;Terms&rdquo;) govern your access to and use of the OmniCiv
          platform (the &ldquo;Service&rdquo;) provided by <PH>ENTITY</PH>. By creating an account or
          using the Service, you agree to these Terms.
        </>
      }
    >
      <LSection n={1} title="The Service">
        <LP>
          OmniCiv provides civil-engineering computation, learning material, and project and report
          tools. Computations are performed by deterministic software and are presented with their
          worked steps and cited standards so that you can independently verify them.
        </LP>
      </LSection>

      <LSection n={2} title="Not professional engineering advice">
        <LP>
          The Service is a computational and educational tool. Its outputs are <strong>not</strong> a
          substitute for the independent judgment of a licensed professional engineer, for
          jurisdiction-specific code interpretation, for peer review, or for a stamped design. You are
          solely responsible for verifying every result and for any decision made using the Service.
        </LP>
        <LP>
          To the extent permitted by law, <PH>ENTITY</PH> disclaims all liability for engineering
          decisions, designs, or outcomes derived from your use of the Service.
        </LP>
      </LSection>

      <LSection n={3} title="Accounts">
        <LUL
          items={[
            "You must provide accurate account information and keep your credentials secure.",
            "You are responsible for activity that occurs under your account.",
            "You must be old enough to form a binding contract in your jurisdiction to use the Service.",
          ]}
        />
      </LSection>

      <LSection n={4} title="Acceptable use">
        <LP>You agree not to:</LP>
        <LUL
          items={[
            "Use the Service in a manner that violates applicable law or infringes the rights of others.",
            "Attempt to disrupt, overload, reverse-engineer, or gain unauthorized access to the Service or its infrastructure.",
            "Misrepresent the Service's outputs as certified, stamped, or independently reviewed engineering work when they are not.",
          ]}
        />
      </LSection>

      <LSection n={5} title="Your content">
        <LP>
          You retain ownership of the projects, inputs, and analyses you create (&ldquo;Your
          Content&rdquo;). You grant <PH>ENTITY</PH> the limited license necessary to store, process,
          and display Your Content for the purpose of operating the Service for you. We do not claim
          ownership of Your Content.
        </LP>
      </LSection>

      <LSection n={6} title="Intellectual property">
        <LP>
          The Service, including its software, learning content authored by OmniCiv, and design, is
          owned by <PH>ENTITY</PH> and its licensors and is protected by intellectual-property law.
          Reference standards and codes remain the property of their respective publishers; the
          Service cites and links to them and does not reproduce their protected text.
        </LP>
      </LSection>

      <LSection n={7} title="Availability & changes">
        <LP>
          The Service is provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis. We
          may modify, suspend, or discontinue features at any time. Hosting may include scheduled or
          incidental downtime.
        </LP>
      </LSection>

      <LSection n={8} title="Disclaimer of warranties">
        <LP>
          To the maximum extent permitted by law, the Service is provided without warranties of any
          kind, whether express or implied, including merchantability, fitness for a particular
          purpose, and non-infringement. We do not warrant that the Service will be uninterrupted or
          error-free.
        </LP>
      </LSection>

      <LSection n={9} title="Limitation of liability">
        <LP>
          To the maximum extent permitted by law, <PH>ENTITY</PH> will not be liable for indirect,
          incidental, special, consequential, or punitive damages, or for lost profits or data,
          arising from your use of the Service. Total liability is limited to the amount you paid, if
          any, for the Service in the <PH>NUMBER</PH> months preceding the claim.
        </LP>
      </LSection>

      <LSection n={10} title="Termination">
        <LP>
          You may stop using the Service and delete your account at any time. We may suspend or
          terminate access for violation of these Terms. Provisions that by their nature should
          survive termination will survive.
        </LP>
      </LSection>

      <LSection n={11} title="Governing law">
        <LP>
          These Terms are governed by the laws of <PH>JURISDICTION</PH>, without regard to its
          conflict-of-laws rules. Disputes will be resolved in the courts located in{" "}
          <PH>JURISDICTION</PH>.
        </LP>
      </LSection>

      <LSection n={12} title="Changes to these Terms">
        <LP>
          We may update these Terms from time to time. Material changes will be posted here with a
          revised effective date. Continued use of the Service after changes take effect constitutes
          acceptance.
        </LP>
      </LSection>
    </LegalPage>
  );
}
