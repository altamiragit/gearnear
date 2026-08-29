"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Loader2, Mail, Lock, ArrowRight, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { SocialAuthButtons } from "@/components/auth/social-auth-buttons";

const schema = z.object({
  email: z.string().email("Please enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

type FormData = z.infer<typeof schema>;

export default function SignInPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  async function onSubmit(data: FormData) {
    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json() as { error?: string; role?: string };
      if (!res.ok) throw new Error(json.error ?? "Login failed");

      toast.success("Welcome back!");
      const redirectMap: Record<string, string> = {
        renter: "/dashboard",
        supplier: "/supplier",
        driver: "/driver",
        admin: "/admin",
      };
      router.push(redirectMap[json.role ?? ""] ?? "/dashboard");
      router.refresh();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Login failed");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex">
      {/* Brand panel */}
      <div
        className="hidden lg:flex lg:w-1/2 relative overflow-hidden flex-col justify-between p-12"
        style={{ background: "linear-gradient(135deg, #0f766e 0%, #115e59 50%, #042f2e 100%)" }}
      >
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-10 w-72 h-72 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-primary-400 rounded-full blur-3xl" />
        </div>

        {/* Logo */}
        <div className="relative flex items-center gap-3">
          <div className="w-10 h-10 bg-white/20 backdrop-blur rounded-xl flex items-center justify-center">
            <MapPin className="w-5 h-5 text-white" />
          </div>
          <span className="text-white font-display font-bold text-xl tracking-tight">GearNear</span>
        </div>

        {/* Hero copy */}
        <div className="relative space-y-6">
          <h1 className="text-4xl font-display font-bold text-white leading-tight">
            Everything you need,<br />
            <span className="text-primary-300">waiting when you land.</span>
          </h1>
          <p className="text-primary-200 text-lg leading-relaxed max-w-sm">
            Premium equipment delivered to your hotel. Work, travel, and live without limits.
          </p>
          {/* Testimonial */}
          <div className="bg-white/10 backdrop-blur rounded-2xl p-6 border border-white/20 max-w-sm">
            <p className="text-white/90 text-sm leading-relaxed italic">
              &ldquo;Two 4K monitors waiting in my hotel room. I closed the deal from my room in NYC. GearNear is a game changer.&rdquo;
            </p>
            <div className="mt-4 flex items-center gap-3">
              <div className="w-8 h-8 bg-primary-400 rounded-full flex items-center justify-center text-white text-xs font-bold">MK</div>
              <div>
                <p className="text-white text-sm font-medium">Marcus K.</p>
                <p className="text-primary-300 text-xs">Senior VP, Consulting</p>
              </div>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="relative flex gap-8">
          {([["2,400+", "Suppliers"], ["18", "Cities"], ["4.9★", "Rating"]] as const).map(([val, label]) => (
            <div key={label}>
              <p className="text-white font-display font-bold text-2xl">{val}</p>
              <p className="text-primary-300 text-sm">{label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Form panel */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12 bg-white">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-sm space-y-8"
        >
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-2">
            <div className="w-8 h-8 bg-primary-700 rounded-lg flex items-center justify-center">
              <MapPin className="w-4 h-4 text-white" />
            </div>
            <span className="font-display font-bold text-primary-900">GearNear</span>
          </div>

          <div>
            <h2 className="text-2xl font-display font-bold text-neutral-900">Welcome back</h2>
            <p className="mt-1 text-neutral-500 text-sm">Sign in to your account to continue</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-neutral-700 text-sm font-medium">Email address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  className="pl-10 h-11 border-neutral-200 focus:border-primary-600 focus:ring-primary-600/20"
                  {...register("email")}
                />
              </div>
              {errors.email && <p className="text-red-500 text-xs">{errors.email.message}</p>}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-neutral-700 text-sm font-medium">Password</Label>
                <Link href="/forgot-password" className="text-xs text-primary-600 hover:text-primary-700 transition-colors">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="pl-10 h-11 border-neutral-200 focus:border-primary-600 focus:ring-primary-600/20"
                  {...register("password")}
                />
              </div>
              {errors.password && <p className="text-red-500 text-xs">{errors.password.message}</p>}
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-11 bg-primary-700 hover:bg-primary-800 text-white font-medium rounded-lg transition-all duration-150 flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>Sign in <ArrowRight className="w-4 h-4" /></>
              )}
            </Button>
          </form>

          <SocialAuthButtons
            onSuccess={(role) => {
              const redirectMap: Record<string, string> = {
                renter: "/dashboard",
                supplier: "/supplier",
                driver: "/driver",
                admin: "/admin",
              };
              toast.success("Welcome back!");
              router.push(redirectMap[role] ?? "/dashboard");
              router.refresh();
            }}
            onError={(msg) => toast.error(msg)}
          />

          <p className="text-center text-sm text-neutral-500">
            Don&apos;t have an account?{" "}
            <Link href="/sign-up" className="text-primary-600 font-medium hover:text-primary-700 transition-colors">
              Create one free
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
