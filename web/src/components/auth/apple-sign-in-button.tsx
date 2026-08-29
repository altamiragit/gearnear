"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";

declare global {
  interface Window {
    AppleID?: {
      auth: {
        init: (config: {
          clientId: string;
          scope: string;
          redirectURI: string;
          usePopup: boolean;
        }) => void;
        signIn: () => Promise<{
          authorization: { id_token: string; code: string };
          user?: { name?: { firstName?: string; lastName?: string }; email?: string };
        }>;
      };
    };
  }
}

interface AppleSignInButtonProps {
  onCredential: (idToken: string) => void;
}

export function AppleSignInButton({ onCredential }: AppleSignInButtonProps) {
  const readyRef = useRef(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const serviceId = process.env.NEXT_PUBLIC_APPLE_SERVICE_ID;
    if (!serviceId) return;

    function initApple() {
      if (readyRef.current || !window.AppleID) return;
      readyRef.current = true;

      window.AppleID.auth.init({
        clientId: serviceId!,
        scope: "name email",
        redirectURI: window.location.origin,
        usePopup: true,
      });
    }

    if (window.AppleID) {
      initApple();
      return;
    }

    const scriptId = "apple-id-script";
    if (document.getElementById(scriptId)) {
      const existing = document.getElementById(scriptId) as HTMLScriptElement;
      existing.addEventListener("load", initApple);
      return () => existing.removeEventListener("load", initApple);
    }

    const script = document.createElement("script");
    script.id = scriptId;
    script.src =
      "https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js";
    script.async = true;
    script.defer = true;
    script.onload = initApple;
    document.head.appendChild(script);
  }, []);

  async function handleClick() {
    if (!window.AppleID) return;
    setIsLoading(true);
    try {
      const result = await window.AppleID.auth.signIn();
      onCredential(result.authorization.id_token);
    } catch {
      // User cancelled or error — do nothing; parent handles errors via onCredential not firing
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isLoading}
      className="w-full h-11 flex items-center justify-center gap-3 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 active:bg-neutral-100 transition-colors duration-150 text-neutral-900 text-sm font-medium disabled:opacity-60 disabled:cursor-not-allowed"
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : (
        <>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            className="w-4 h-4 fill-current flex-shrink-0"
            aria-hidden="true"
          >
            <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" />
          </svg>
          <span>Continue with Apple</span>
        </>
      )}
    </button>
  );
}
