import type { Metadata } from "next";
import Link from "next/link";
import { Mail, Clock, Package, LifeBuoy } from "lucide-react";

/**
 * Static on purpose. A contact form needs somewhere to send mail, and the backend
 * has no mail path yet — a form that silently discards what people type is worse
 * than an address they can actually write to. Swap in a form once mail is wired.
 */
export const metadata: Metadata = {
  title: "Contact · GearNear",
  description: "How to reach GearNear about a booking, a listing, or an account.",
};

const ROUTES = [
  {
    icon: Package,
    heading: "A booking or delivery",
    body: "Something late, missing, or not as described. Include your booking reference — it is on the booking in your dashboard.",
    email: "[SUPPORT EMAIL]",
  },
  {
    icon: LifeBuoy,
    heading: "Listing or payouts",
    body: "For suppliers: help with a listing, delivery windows, verification, or a payout that has not arrived.",
    email: "[SUPPLIER EMAIL]",
  },
  {
    icon: Mail,
    heading: "Privacy and data",
    body: "Requests about the data we hold, corrections, or deletion. See the privacy policy for what we keep and for how long.",
    email: "[PRIVACY EMAIL]",
  },
];

export default function ContactPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-28 pb-24">
      <Link href="/" className="text-sm text-primary-700 hover:underline">
        ← Back to GearNear
      </Link>

      <h1 className="mt-6 text-4xl font-display font-bold text-neutral-900">Contact us</h1>
      <p className="mt-4 text-neutral-600 leading-relaxed">
        Tell us which of these fits and we will get to you faster. If a rental is in
        progress and something has gone wrong, say so in the subject line.
      </p>

      <div className="mt-10 space-y-4">
        {ROUTES.map(({ icon: Icon, heading, body, email }) => (
          <div key={heading} className="bg-white rounded-2xl border border-neutral-200 p-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 shrink-0 bg-primary-50 text-primary-700 rounded-xl flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display font-semibold text-neutral-900">{heading}</h2>
                <p className="mt-1 text-sm text-neutral-600 leading-relaxed">{body}</p>
                <a
                  href={`mailto:${email}`}
                  className="mt-3 inline-block text-sm font-medium text-primary-700 hover:underline"
                >
                  {email}
                </a>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-10 flex items-start gap-3 text-sm text-neutral-500">
        <Clock className="w-4 h-4 mt-0.5 shrink-0" />
        <p>
          We aim to reply within [RESPONSE TIME] on working days. GearNear is operated by
          [OPERATING ENTITY], [REGISTERED ADDRESS].
        </p>
      </div>
    </div>
  );
}
