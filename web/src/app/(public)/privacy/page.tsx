import type { Metadata } from "next";
import { LegalPage, Section, Bullets } from "@/components/legal/legal-page";

/**
 * Written against what the application actually stores and sends, not a template:
 * account and session data, bookings, deposits, uploaded listing photos, delivery
 * addresses, audit rows, and Stripe as the payment processor. Needs legal review
 * before launch, and each [SQUARE BRACKET] is a fact only the operator knows.
 */
export const metadata: Metadata = {
  title: "Privacy Policy · GearNear",
  description: "What GearNear collects, why, who it is shared with, and your rights.",
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="14 September 2026"
      intro="This explains what we collect when you use GearNear, why we collect it, who
        it is shared with, and what you can ask us to do with it. We collect what a rental
        marketplace needs to work and not more."
    >
      <Section heading="Who is responsible">
        <p>
          [OPERATING ENTITY], registered in [JURISDICTION] at [REGISTERED ADDRESS], is the
          data controller. Contact us at{" "}
          <a className="text-primary-700 hover:underline" href="mailto:[PRIVACY EMAIL]">[PRIVACY EMAIL]</a>.
        </p>
      </Section>

      <Section heading="What we collect">
        <p><strong>You give us:</strong></p>
        <Bullets
          items={[
            "Account details: name, email address, password, and optionally a phone number.",
            "Supplier details: business name, listings, photographs you upload, and payout information.",
            "Booking details: rental dates, the delivery address, and any notes you add.",
            "Anything you send us in a message or a dispute.",
          ]}
        />
        <p><strong>We record as you use the service:</strong></p>
        <Bullets
          items={[
            "Booking, payment and deposit history.",
            "Administrative actions taken on an account, kept as an audit record.",
            "Technical data such as IP address and session information, used to keep accounts secure.",
          ]}
        />
        <p>
          If you sign in with Google we receive your name and email address from that
          account. We never receive your Google password.
        </p>
        <p>
          <strong>We never see or store your card details.</strong> Payments go directly to
          our payment provider.
        </p>
      </Section>

      <Section heading="Why we use it">
        <Bullets
          items={[
            "To operate your account and run bookings, deliveries and returns.",
            "To take payment, hold and release deposits, and pay suppliers.",
            "To share the details a rental needs between renter and supplier — see below.",
            "To resolve disputes and to investigate fraud or misuse.",
            "To meet tax, accounting and other legal obligations.",
          ]}
        />
      </Section>

      <Section heading="What the other party sees">
        <p>
          A rental cannot happen anonymously. When a booking is confirmed we share what the
          other side needs and nothing beyond it:
        </p>
        <Bullets
          items={[
            "The supplier sees the renter's name, the delivery address, and contact details for the delivery.",
            "The renter sees the supplier's business name, verification status, and contact details.",
          ]}
        />
        <p>
          Until a booking is confirmed, neither party receives the other&rsquo;s contact
          details.
        </p>
      </Section>

      <Section heading="Who else we share with">
        <Bullets
          items={[
            "Stripe, our payment processor, to take payment and make payouts.",
            "Our hosting and email providers, acting on our instructions.",
            "Authorities or advisers where the law requires it.",
          ]}
        />
        <p>We do not sell your personal data, and we do not share it for advertising.</p>
      </Section>

      <Section heading="How long we keep it">
        <p>
          Account data is kept while your account is open. Booking, payment and deposit
          records are kept for [RETENTION PERIOD] after a rental completes, because tax and
          accounting rules require it. Audit records of administrative actions are kept for
          [AUDIT RETENTION PERIOD]. After that, data is deleted or anonymised.
        </p>
      </Section>

      <Section heading="Your rights">
        <p>You can ask us to:</p>
        <Bullets
          items={[
            "Give you a copy of the data we hold about you.",
            "Correct anything inaccurate.",
            "Delete your data, where we are not required to keep it.",
            "Restrict or object to a particular use.",
            "Export your data in a portable format.",
          ]}
        />
        <p>
          Write to{" "}
          <a className="text-primary-700 hover:underline" href="mailto:[PRIVACY EMAIL]">[PRIVACY EMAIL]</a>{" "}
          and we will respond within [RESPONSE WINDOW]. If you are unhappy with the outcome
          you can complain to [SUPERVISORY AUTHORITY].
        </p>
      </Section>

      <Section heading="Cookies and security">
        <p>
          We use a single session cookie to keep you signed in. It is strictly necessary for
          the service to work and is not used for tracking or advertising.
        </p>
        <p>
          Passwords are stored hashed, never in plain text. Access to production data is
          limited to people who need it, and administrative actions are logged.
        </p>
      </Section>

      <Section heading="Changes">
        <p>
          If we change this policy we will update the date above and, where the change is
          material, tell registered users directly.
        </p>
      </Section>
    </LegalPage>
  );
}
