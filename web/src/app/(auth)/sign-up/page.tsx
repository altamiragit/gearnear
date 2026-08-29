"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, Mail, Lock, ArrowRight, MapPin, ShoppingBag, Package, User, Phone, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import type { Role } from "@/types/auth";
import { SocialAuthButtons } from "@/components/auth/social-auth-buttons";

const accountSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  phone: z.string().optional(),
});

type AccountData = z.infer<typeof accountSchema>;

const roleOptions = [
  {
    id: "renter" as Role,
    icon: ShoppingBag,
    title: "I want to rent gear",
    description: "Browse and reserve equipment for your travels",
    benefits: ["Delivered to your hotel", "Wide range of gear", "Easy returns"],
  },
  {
    id: "supplier" as Role,
    icon: Package,
    title: "I want to list my gear",
    description: "Earn income by renting your equipment to travelers",
    benefits: ["Set your own prices", "Flexible availability", "Secure payments"],
  },
];

const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 40 : -40,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction < 0 ? 40 : -40,
    opacity: 0,
  }),
};

export default function SignUpPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<AccountData>({
    resolver: zodResolver(accountSchema),
  });

  function goToStep2() {
    if (!selectedRole) {
      toast.error("Please select an account type");
      return;
    }
    setDirection(1);
    setStep(2);
  }

  async function onSubmit(data: AccountData) {
    if (!selectedRole) return;
    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, role: selectedRole }),
      });
      const json = await res.json() as { error?: string; role?: string };
      if (!res.ok) throw new Error(json.error ?? "Registration failed");

      toast.success("Account created! Welcome to GearNear.");
      const redirectMap: Record<string, string> = {
        renter: "/dashboard",
        supplier: "/supplier",
        driver: "/driver",
        admin: "/admin",
      };
      router.push(redirectMap[json.role ?? ""] ?? "/dashboard");
      router.refresh();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Registration failed");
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
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-10 w-72 h-72 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-primary-400 rounded-full blur-3xl" />
        </div>

        <div className="relative flex items-center gap-3">
          <div className="w-10 h-10 bg-white/20 backdrop-blur rounded-xl flex items-center justify-center">
            <MapPin className="w-5 h-5 text-white" />
          </div>
          <span className="text-white font-display font-bold text-xl tracking-tight">GearNear</span>
        </div>

        <div className="relative space-y-6">
          <h1 className="text-4xl font-display font-bold text-white leading-tight">
            Join thousands of<br />
            <span className="text-primary-300">smart travelers.</span>
          </h1>
          <p className="text-primary-200 text-lg leading-relaxed max-w-sm">
            Whether you need gear or want to earn from yours — GearNear connects you with the right people.
          </p>

          <div className="space-y-3 max-w-sm">
            {[
              "No minimum commitment",
              "Free to create an account",
              "Instant access after signup",
            ].map((item) => (
              <div key={item} className="flex items-center gap-3">
                <div className="w-5 h-5 bg-primary-400/30 rounded-full flex items-center justify-center flex-shrink-0">
                  <Check className="w-3 h-3 text-primary-300" />
                </div>
                <span className="text-primary-200 text-sm">{item}</span>
              </div>
            ))}
          </div>
        </div>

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
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12 bg-white overflow-hidden">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="w-8 h-8 bg-primary-700 rounded-lg flex items-center justify-center">
              <MapPin className="w-4 h-4 text-white" />
            </div>
            <span className="font-display font-bold text-primary-900">GearNear</span>
          </div>

          {/* Step indicator */}
          <div className="flex items-center gap-2 mb-8">
            {[1, 2].map((s) => (
              <div key={s} className="flex items-center gap-2">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                  s <= step ? "bg-primary-700 text-white" : "bg-neutral-100 text-neutral-400"
                }`}>
                  {s < step ? <Check className="w-3.5 h-3.5" /> : s}
                </div>
                {s < 2 && <div className={`w-12 h-0.5 transition-colors ${s < step ? "bg-primary-700" : "bg-neutral-200"}`} />}
              </div>
            ))}
            <span className="ml-2 text-xs text-neutral-400">Step {step} of 2</span>
          </div>

          <AnimatePresence mode="wait" custom={direction}>
            {step === 1 && (
              <motion.div
                key="step1"
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-6"
              >
                <div>
                  <h2 className="text-2xl font-display font-bold text-neutral-900">Create your account</h2>
                  <p className="mt-1 text-neutral-500 text-sm">Choose how you want to use GearNear</p>
                </div>

                <div className="space-y-3">
                  {roleOptions.map((option) => {
                    const Icon = option.icon;
                    const isSelected = selectedRole === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => setSelectedRole(option.id)}
                        className={`w-full text-left p-5 rounded-xl border-2 transition-all duration-200 ${
                          isSelected
                            ? "border-primary-600 bg-primary-50"
                            : "border-neutral-200 hover:border-neutral-300 bg-white"
                        }`}
                      >
                        <div className="flex items-start gap-4">
                          <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors ${
                            isSelected ? "bg-primary-600" : "bg-neutral-100"
                          }`}>
                            <Icon className={`w-5 h-5 ${isSelected ? "text-white" : "text-neutral-500"}`} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <p className={`font-semibold text-sm ${isSelected ? "text-primary-900" : "text-neutral-900"}`}>
                                {option.title}
                              </p>
                              {isSelected && (
                                <div className="w-5 h-5 bg-primary-600 rounded-full flex items-center justify-center flex-shrink-0">
                                  <Check className="w-3 h-3 text-white" />
                                </div>
                              )}
                            </div>
                            <p className="text-xs text-neutral-500 mt-0.5">{option.description}</p>
                            <div className="mt-3 flex flex-wrap gap-2">
                              {option.benefits.map((b) => (
                                <span key={b} className={`text-xs px-2 py-0.5 rounded-full ${
                                  isSelected ? "bg-primary-100 text-primary-700" : "bg-neutral-100 text-neutral-600"
                                }`}>
                                  {b}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <Button
                  type="button"
                  onClick={goToStep2}
                  className="w-full h-11 bg-primary-700 hover:bg-primary-800 text-white font-medium rounded-lg transition-all duration-150 flex items-center justify-center gap-2"
                >
                  Continue <ArrowRight className="w-4 h-4" />
                </Button>

                <p className="text-center text-sm text-neutral-500">
                  Already have an account?{" "}
                  <Link href="/sign-in" className="text-primary-600 font-medium hover:text-primary-700 transition-colors">
                    Sign in
                  </Link>
                </p>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-6"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => { setDirection(-1); setStep(1); }}
                    className="text-xs text-neutral-400 hover:text-neutral-600 transition-colors mb-3 flex items-center gap-1"
                  >
                    ← Back
                  </button>
                  <h2 className="text-2xl font-display font-bold text-neutral-900">Your details</h2>
                  <p className="mt-1 text-neutral-500 text-sm">
                    Creating a{" "}
                    <span className="font-medium text-primary-700">
                      {selectedRole === "supplier" ? "supplier" : "renter"}
                    </span>{" "}
                    account
                  </p>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="fullName" className="text-neutral-700 text-sm font-medium">Full name</Label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                      <Input
                        id="fullName"
                        type="text"
                        autoComplete="name"
                        placeholder="Alex Johnson"
                        className="pl-10 h-11 border-neutral-200 focus:border-primary-600 focus:ring-primary-600/20"
                        {...register("fullName")}
                      />
                    </div>
                    {errors.fullName && <p className="text-red-500 text-xs">{errors.fullName.message}</p>}
                  </div>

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
                    <Label htmlFor="password" className="text-neutral-700 text-sm font-medium">Password</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                      <Input
                        id="password"
                        type="password"
                        autoComplete="new-password"
                        placeholder="At least 8 characters"
                        className="pl-10 h-11 border-neutral-200 focus:border-primary-600 focus:ring-primary-600/20"
                        {...register("password")}
                      />
                    </div>
                    {errors.password && <p className="text-red-500 text-xs">{errors.password.message}</p>}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="phone" className="text-neutral-700 text-sm font-medium">
                      Phone <span className="text-neutral-400 font-normal">(optional)</span>
                    </Label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                      <Input
                        id="phone"
                        type="tel"
                        autoComplete="tel"
                        placeholder="+1 (555) 000-0000"
                        className="pl-10 h-11 border-neutral-200 focus:border-primary-600 focus:ring-primary-600/20"
                        {...register("phone")}
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    disabled={isLoading}
                    className="w-full h-11 bg-primary-700 hover:bg-primary-800 text-white font-medium rounded-lg transition-all duration-150 flex items-center justify-center gap-2 mt-2"
                  >
                    {isLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>Create account <ArrowRight className="w-4 h-4" /></>
                    )}
                  </Button>
                </form>

                <SocialAuthButtons
                  requestedRole={selectedRole ?? undefined}
                  onSuccess={(role) => {
                    const redirectMap: Record<string, string> = {
                      renter: "/dashboard",
                      supplier: "/supplier",
                      driver: "/driver",
                      admin: "/admin",
                    };
                    toast.success("Account created! Welcome to GearNear.");
                    router.push(redirectMap[role] ?? "/dashboard");
                    router.refresh();
                  }}
                  onError={(msg) => toast.error(msg)}
                />

                <p className="text-center text-xs text-neutral-400">
                  By creating an account, you agree to our{" "}
                  <Link href="/terms" className="text-primary-600 hover:underline">Terms</Link>{" "}
                  and{" "}
                  <Link href="/privacy" className="text-primary-600 hover:underline">Privacy Policy</Link>.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
