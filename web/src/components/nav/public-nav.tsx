"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { MapPin, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";

export function PublicNav() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-white/95 backdrop-blur-md shadow-sm border-b border-neutral-100"
          : "bg-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 bg-primary-700 rounded-lg flex items-center justify-center group-hover:bg-primary-800 transition-colors">
            <MapPin className="w-4 h-4 text-white" />
          </div>
          <span className="font-display font-bold text-primary-900 text-lg tracking-tight">GearNear</span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-8">
          {(
            [
              ["How it works", "/#how-it-works"],
              ["Cities", "/#cities"],
              ["Pricing", "/#pricing"],
            ] as [string, string][]
          ).map(([label, href]) => (
            <Link
              key={label}
              href={href}
              className="text-sm font-medium text-neutral-600 hover:text-primary-700 transition-colors"
            >
              {label}
            </Link>
          ))}
        </nav>

        {/* Desktop CTA */}
        <div className="hidden md:flex items-center gap-3">
          <Link href="/sign-in">
            <Button variant="ghost" size="sm" className="text-neutral-700 hover:text-primary-700">
              Sign in
            </Button>
          </Link>
          <Link href="/sign-up">
            <Button size="sm" className="bg-accent-600 hover:bg-accent-700 text-white px-5">
              Get started
            </Button>
          </Link>
        </div>

        {/* Mobile menu toggle */}
        <button className="md:hidden p-2" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Toggle menu">
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-white border-t border-neutral-100 px-4 pb-4 space-y-4"
          >
            {(
              [
                ["How it works", "/#how-it-works"],
                ["Cities", "/#cities"],
                ["Pricing", "/#pricing"],
              ] as [string, string][]
            ).map(([label, href]) => (
              <Link
                key={label}
                href={href}
                className="block text-sm font-medium text-neutral-700 py-2"
                onClick={() => setMobileOpen(false)}
              >
                {label}
              </Link>
            ))}
            <div className="pt-2 flex gap-3">
              <Link href="/sign-in" className="flex-1">
                <Button variant="outline" className="w-full">
                  Sign in
                </Button>
              </Link>
              <Link href="/sign-up" className="flex-1">
                <Button className="w-full bg-accent-600 hover:bg-accent-700 text-white">Get started</Button>
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
