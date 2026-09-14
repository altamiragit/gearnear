import Link from "next/link";
import { ArrowRight, Package, MapPin, Clock, Shield, Star, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCities, getCategories } from "@/lib/api/catalog";
import { HeroSearch } from "@/components/landing/hero-search";
import { CategoryPills } from "@/components/landing/category-pills";

export default async function LandingPage() {
  const [cities, categories] = await Promise.all([
    getCities().catch(() => []),
    getCategories().catch(() => []),
  ]);

  return (
    <div className="overflow-hidden">
      {/* ── Hero ─────────────────────────────────────────────── */}
      <section className="relative min-h-screen flex items-center justify-center pt-16">
        {/* Background gradient */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary-950 via-primary-900 to-primary-800" />
        {/* Decorative blobs */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary-600/30 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-amber-500/20 rounded-full blur-3xl" />

        <div className="relative z-10 max-w-4xl mx-auto px-4 text-center">
          {/* Eyebrow */}
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur text-primary-200 text-sm font-medium px-4 py-2 rounded-full border border-white/20 mb-8">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            Delivered and set up where you work
          </div>

          <h1 className="text-5xl md:text-7xl font-display font-bold text-white leading-tight tracking-tight">
            The office kit you need,
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-300 to-amber-400">
              only for as long as you need it.
            </span>
          </h1>

          <p className="mt-6 text-lg md:text-xl text-primary-200 max-w-2xl mx-auto leading-relaxed">
            Rent monitors, standing desks, chairs and meeting-room kit from local suppliers.
            Delivered to your office, coworking space or home desk, and collected when you are done.
          </p>

          {/* Search / CTA */}
          <div className="mt-10">
            <HeroSearch cities={cities} />
          </div>

          {/* Trust signals */}
          <div className="mt-10 flex flex-wrap items-center justify-center gap-6 text-primary-300 text-sm">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4" /> Secure payments
            </div>
            <div className="flex items-center gap-2">
              <Star className="w-4 h-4" /> 4.9 avg rating
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4" /> Same-day delivery
            </div>
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
          <div className="w-6 h-10 border-2 border-white/30 rounded-full flex items-start justify-center p-1.5">
            <div className="w-1 h-2.5 bg-white/60 rounded-full" />
          </div>
        </div>
      </section>

      {/* ── Category pills ───────────────────────────────────── */}
      <section className="py-12 bg-white border-b border-neutral-100">
        <div className="max-w-7xl mx-auto px-4">
          <CategoryPills categories={categories} />
        </div>
      </section>

      {/* ── How it works ─────────────────────────────────────── */}
      <section id="how-it-works" className="py-24 bg-neutral-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-display font-bold text-neutral-900">How GearNear works</h2>
            <p className="mt-4 text-lg text-neutral-500 max-w-xl mx-auto">
              From reservation to return in three simple steps.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {(
              [
                {
                  step: "01",
                  icon: Package,
                  title: "Browse & reserve",
                  desc: "Search equipment in your city. Filter by category, dates, and budget. Instant booking available.",
                },
                {
                  step: "02",
                  icon: MapPin,
                  title: "We deliver and set up",
                  desc: "Your kit arrives in the delivery window you choose, at the office, coworking space or desk you name.",
                },
                {
                  step: "03",
                  icon: Clock,
                  title: "We collect when you're done",
                  desc: "Tell us the end date and a driver picks it up. Nothing to store, nothing to dispose of.",
                },
              ] as const
            ).map(({ step, icon: Icon, title, desc }) => (
              <div
                key={step}
                className="relative bg-white rounded-2xl p-8 shadow-[0_4px_6px_-1px_rgb(0_0_0/0.07)] hover:shadow-[0_10px_15px_-3px_rgb(0_0_0/0.08)] transition-shadow"
              >
                <div className="text-6xl font-display font-black text-primary-100 absolute top-6 right-8 select-none">
                  {step}
                </div>
                <div className="relative">
                  <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center mb-5">
                    <Icon className="w-6 h-6 text-primary-700" />
                  </div>
                  <h3 className="text-lg font-display font-bold text-neutral-900 mb-3">{title}</h3>
                  <p className="text-neutral-500 text-sm leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Cities ───────────────────────────────────────────── */}
      <section id="cities" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-display font-bold text-neutral-900">Available cities</h2>
            <p className="mt-4 text-lg text-neutral-500">More cities launching soon.</p>
          </div>
          {cities.length > 0 ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {cities.map(city => (
                <Link
                  key={city.id}
                  href={`/browse?cityId=${city.id}`}
                  className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary-800 to-primary-950 p-6 text-white hover:shadow-[0_20px_25px_-5px_rgb(0_0_0/0.2)] transition-all"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-primary-600/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <MapPin className="w-6 h-6 text-primary-300 mb-3" />
                  <h3 className="font-display font-bold text-xl">{city.name}</h3>
                  <p className="text-primary-300 text-sm mt-1">{city.countryCode}</p>
                  <div className="mt-4 flex items-center gap-1.5 text-xs font-medium text-amber-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                    Browse gear
                    <ArrowRight className="w-3 h-3" />
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-center text-neutral-400">Cities coming soon — check back shortly.</p>
          )}
        </div>
      </section>

      {/* ── Stats ────────────────────────────────────────────── */}
      <section className="py-20 bg-primary-950">
        <div className="max-w-4xl mx-auto px-4 grid grid-cols-3 gap-8 text-center">
          {(
            [
              ["2,400+", "Trusted suppliers"],
              ["18", "Cities launching"],
              ["4.9★", "Average rating"],
            ] as [string, string][]
          ).map(([num, label]) => (
            <div key={label}>
              <p className="text-4xl md:text-5xl font-display font-black text-white">{num}</p>
              <p className="mt-2 text-primary-300 text-sm">{label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────────── */}
      <section className="py-24 bg-white">
        <div className="max-w-2xl mx-auto px-4 text-center">
          <h2 className="text-4xl font-display font-bold text-neutral-900">Ready to kit out your desk?</h2>
          <p className="mt-4 text-lg text-neutral-500">
            Rent what you need for a week, a project, or a whole team.
          </p>
          <div className="mt-8 flex flex-wrap gap-4 justify-center">
            <Link href="/sign-up?role=renter">
              <Button
                size="lg"
                className="bg-accent-600 hover:bg-accent-700 text-white px-8 h-12 text-base font-semibold"
              >
                Start renting <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </Link>
            <Link href="/sign-up?role=supplier">
              <Button
                size="lg"
                variant="outline"
                className="border-neutral-200 text-neutral-700 px-8 h-12 text-base"
              >
                List your gear
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ───────────────────────────────────────────── */}
      <footer className="bg-neutral-950 text-neutral-400 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 bg-primary-700 rounded-lg flex items-center justify-center">
                <MapPin className="w-3.5 h-3.5 text-white" />
              </div>
              <span className="font-display font-bold text-white text-lg">GearNear</span>
            </div>
            <p className="text-sm">© 2026 GearNear. The office kit you need, only for as long as you need it.</p>
            <div className="flex gap-6 text-sm">
              <Link href="/privacy" className="hover:text-white transition-colors">
                Privacy
              </Link>
              <Link href="/terms" className="hover:text-white transition-colors">
                Terms
              </Link>
              <Link href="/contact" className="hover:text-white transition-colors">
                Contact
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
