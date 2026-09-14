import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Shared shell for the policy pages so they stay visually consistent and only
 * differ in prose. Deliberately plain — these are read, not browsed.
 */
export function LegalPage({
  title,
  updated,
  intro,
  children,
}: {
  title: string;
  updated: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-28 pb-24">
      <Link href="/" className="text-sm text-primary-700 hover:underline">
        ← Back to GearNear
      </Link>

      <h1 className="mt-6 text-4xl font-display font-bold text-neutral-900">{title}</h1>
      <p className="mt-3 text-sm text-neutral-500">Last updated {updated}</p>
      <p className="mt-6 text-neutral-600 leading-relaxed">{intro}</p>

      <div className="mt-10 space-y-10">{children}</div>
    </div>
  );
}

export function Section({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-xl font-display font-semibold text-neutral-900">{heading}</h2>
      <div className="mt-3 space-y-3 text-neutral-600 leading-relaxed">{children}</div>
    </section>
  );
}

export function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2 list-disc pl-5 marker:text-neutral-400">
      {items.map(item => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}
