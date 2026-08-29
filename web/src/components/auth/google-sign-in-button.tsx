"use client";

import { useEffect, useRef } from "react";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential: string }) => void;
          }) => void;
          renderButton: (
            el: HTMLElement,
            config: {
              theme: string;
              size: string;
              width: number;
              text: string;
            }
          ) => void;
          prompt: () => void;
        };
      };
    };
  }
}

interface GoogleSignInButtonProps {
  onCredential: (idToken: string) => void;
  width?: number;
}

export function GoogleSignInButton({ onCredential, width = 340 }: GoogleSignInButtonProps) {
  const divRef = useRef<HTMLDivElement>(null);
  const initializedRef = useRef(false);

  useEffect(() => {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!clientId) return;

    function initializeButton() {
      if (!divRef.current || initializedRef.current || !window.google) return;
      initializedRef.current = true;

      window.google.accounts.id.initialize({
        client_id: clientId!,
        callback: (response) => {
          onCredential(response.credential);
        },
      });

      window.google.accounts.id.renderButton(divRef.current, {
        theme: "outline",
        size: "large",
        width: width,
        text: "continue_with",
      });
    }

    // If the script is already loaded, initialize immediately
    if (window.google) {
      initializeButton();
      return;
    }

    // Otherwise load the script
    const scriptId = "google-gsi-script";
    if (document.getElementById(scriptId)) {
      // Script tag exists but not yet loaded — wait for it
      const existing = document.getElementById(scriptId) as HTMLScriptElement;
      existing.addEventListener("load", initializeButton);
      return () => existing.removeEventListener("load", initializeButton);
    }

    const script = document.createElement("script");
    script.id = scriptId;
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = initializeButton;
    document.head.appendChild(script);

    return () => {
      // Don't remove the script — it may be shared by other instances
    };
  }, [onCredential, width]);

  return (
    <div
      ref={divRef}
      style={{ minHeight: 44, display: "flex", alignItems: "center", justifyContent: "center" }}
    />
  );
}
