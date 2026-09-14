import type { Metadata } from "next";
import { LegalPage, Section, Bullets } from "@/components/legal/legal-page";

/**
 * Drafted to fit how GearNear actually works — a marketplace that takes payment,
 * holds a deposit and hands equipment between two parties — rather than generic
 * boilerplate. It still needs a lawyer's review before the platform takes live
 * payments, and every [SQUARE BRACKET] below is a fact only the operator knows.
 */
export const metadata: Metadata = {
  title: "Terms of Service · GearNear",
  description: "The terms that apply to renting and listing equipment on GearNear.",
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      updated="14 September 2026"
      intro="GearNear is a marketplace. We connect people who need office equipment with
        suppliers who rent it out, handle the payment, and set the ground rules both sides
        agree to. These terms explain what we do, what we do not do, and what each party is
        responsible for."
    >
      <Section heading="1. Who you are contracting with">
        <p>
          GearNear is operated by [OPERATING ENTITY], registered in [JURISDICTION] at
          [REGISTERED ADDRESS]. &ldquo;We&rdquo; and &ldquo;GearNear&rdquo; mean that
          company. By creating an account you agree to these terms.
        </p>
        <p>
          You must be 18 or older and able to enter a binding contract. Business accounts
          must be opened by someone authorised to act for that business.
        </p>
      </Section>

      <Section heading="2. What GearNear is, and is not">
        <p>
          We provide the platform. The rental agreement itself is between the renter and
          the supplier. We are not the owner, hirer, or insurer of any item listed.
        </p>
        <p>We are responsible for:</p>
        <Bullets
          items={[
            "Operating the platform and processing payments through our payment provider.",
            "Holding and releasing deposits according to these terms.",
            "Providing a dispute process and acting on it in good faith.",
          ]}
        />
        <p>We are not responsible for:</p>
        <Bullets
          items={[
            "The condition, safety, legality or fitness for purpose of any listed item.",
            "A supplier failing to deliver, or a renter failing to return.",
            "Loss or damage arising from the use of rented equipment.",
          ]}
        />
      </Section>

      <Section heading="3. Bookings and payment">
        <p>
          A booking is confirmed when the supplier accepts it, or immediately for items
          marked instant booking. You are charged the rental amount at that point. Prices
          shown include our service fee and are in the currency displayed at checkout.
        </p>
        <p>
          Suppliers set their own rates, delivery windows and buffer periods. A booking
          covers the dates shown and nothing beyond them; keeping an item past the return
          date may incur additional daily charges at the listed rate.
        </p>
      </Section>

      <Section heading="4. Deposits">
        <p>
          Most items require a refundable deposit, shown before you pay. It covers damage
          beyond fair wear and tear, loss, or failure to return the item.
        </p>
        <p>
          The deposit is released after the supplier confirms the item is back in
          acceptable condition, normally within [N] business days of return. If a supplier
          claims against a deposit, we will tell you why and give you the opportunity to
          respond before any deduction is finalised.
        </p>
        <p>
          <strong>[REVIEW: the platform currently takes the deposit as a charge rather
          than an authorisation hold. That is a product decision with consumer-law
          implications and should be settled before live payments.]</strong>
        </p>
      </Section>

      <Section heading="5. Cancellations">
        <p>
          Each listing displays the cancellation policy that applies to it, and the policy
          in force at the time of booking is the one that governs that booking.
        </p>
        <Bullets
          items={[
            "Renter cancels before the supplier accepts: full refund.",
            "Renter cancels after acceptance: refunded per the listing's policy, less any non-refundable portion shown at checkout.",
            "Supplier cancels at any point: the renter is refunded in full, including fees.",
          ]}
        />
      </Section>

      <Section heading="6. Responsibilities of renters">
        <Bullets
          items={[
            "Use the equipment as intended and keep it secure.",
            "Be available to receive and return the item within the agreed delivery window.",
            "Report damage or a fault promptly rather than at the end of the rental.",
            "Do not sublet, resell, modify or remove the item from the agreed city.",
          ]}
        />
      </Section>

      <Section heading="7. Responsibilities of suppliers">
        <Bullets
          items={[
            "List only equipment you own or are entitled to rent out.",
            "Describe items accurately, including condition, and keep photographs current.",
            "Supply items clean, working and safe, and honour accepted bookings.",
            "Hold any insurance and licences your jurisdiction requires.",
          ]}
        />
        <p>
          Suppliers are paid out after a rental completes, less our service fee, on the
          schedule shown in the payouts area of your dashboard.
        </p>
      </Section>

      <Section heading="8. Disputes">
        <p>
          Raise a dispute through the platform and we will review the booking record,
          messages and any evidence both parties provide. We may hold a deposit or a payout
          while a dispute is open. Our decision on releasing funds we hold is final as far
          as the platform is concerned, and does not prevent either party pursuing the
          other through other means.
        </p>
      </Section>

      <Section heading="9. Suspension and termination">
        <p>
          We may suspend or close an account that breaches these terms, misrepresents
          items, or puts other users at risk. You may close your account at any time;
          obligations arising from bookings already made survive closure.
        </p>
      </Section>

      <Section heading="10. Liability">
        <p>
          Nothing here limits liability for death or personal injury caused by negligence,
          for fraud, or for anything that cannot be limited under [JURISDICTION] law. Subject
          to that, our total liability in connection with any booking is limited to the
          amount of fees we received for that booking.
        </p>
      </Section>

      <Section heading="11. Changes and contact">
        <p>
          We may update these terms. Material changes will be notified to registered users,
          and bookings already made continue under the terms in force when they were made.
        </p>
        <p>
          Questions go to <a className="text-primary-700 hover:underline" href="mailto:[SUPPORT EMAIL]">[SUPPORT EMAIL]</a>.
          These terms are governed by the law of [JURISDICTION].
        </p>
      </Section>
    </LegalPage>
  );
}
