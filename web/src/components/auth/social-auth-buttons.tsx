"use client";

import { useState } from "react";
import { GoogleSignInButton } from "./google-sign-in-button";
import { AppleSignInButton } from "./apple-sign-in-button";

interface SocialAuthButtonsProps {
  requestedRole?: string;
  onSuccess: (role: string) => void;
  onError: (message: string) => void;
}

export function SocialAuthButtons({ requestedRole, onSuccess, onError }: SocialAuthButtonsProps) {
  const [isPending, setIsPending] = useState(false);

  async function handleOAuth(provider: "google" | "apple", idToken: string) {
    if (isPending) return;
    setIsPending(true);
    try {
      const res = await fetch("/api/auth/oauth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, idToken, requestedRole }),
      });
      const json = (await res.json()) as { success: boolean; role?: string; error?: string };

      if (!res.ok || !json.success) {
        onError(json.error ?? `${provider === "google" ? "Google" : "Apple"} sign-in failed`);
        return;
      }

      onSuccess(json.role ?? "renter");
    } catch {
      onError("Something went wrong. Please try again.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div className="space-y-3">
      {/* Divider */}
      <div className="relative flex items-center gap-3">
        <div className="flex-1 h-px bg-neutral-200" />
        <span className="text-xs text-neutral-400 font-medium whitespace-nowrap">or continue with</span>
        <div className="flex-1 h-px bg-neutral-200" />
      </div>

      {/* Social buttons */}
      <div className="space-y-3">
        <div className={isPending ? "pointer-events-none opacity-60" : ""}>
          <GoogleSignInButton
            onCredential={(idToken) => handleOAuth("google", idToken)}
          />
        </div>

        <div className={isPending ? "pointer-events-none opacity-60" : ""}>
          <AppleSignInButton
            onCredential={(idToken) => handleOAuth("apple", idToken)}
          />
        </div>
      </div>
    </div>
  );
}
