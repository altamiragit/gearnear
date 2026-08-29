import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["selector", '[data-theme="dark"]'],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    // ─── Containers ──────────────────────────────────────────────────────────
    container: {
      center: true,
      padding: {
        DEFAULT: "1rem",
        sm: "1.5rem",
        lg: "2rem",
        xl: "2rem",
        "2xl": "2rem",
      },
      screens: {
        sm: "640px",
        md: "768px",
        lg: "1024px",
        xl: "1280px",
        "2xl": "1536px",
      },
    },

    extend: {
      // ─── Color Palette ────────────────────────────────────────────────────
      colors: {
        // Primary: Deep Teal — trustworthy, modern, travel-associated
        primary: {
          50: "#F0FDFA",
          100: "#CCFBF1",
          200: "#99F6E4",
          300: "#5EEAD4",
          400: "#2DD4BF",
          500: "#14B8A6",
          600: "#0D9488",
          700: "#0F766E", // ← brand signature
          800: "#115E59",
          900: "#134E4A",
          950: "#042F2E",
          DEFAULT: "#0F766E",
        },

        // Accent: Warm Amber — urgency, warmth, conversion moments
        accent: {
          50: "#FFFBEB",
          100: "#FEF3C7",
          200: "#FDE68A",
          300: "#FCD34D",
          400: "#FBBF24",
          500: "#F59E0B",
          600: "#D97706", // ← CTA signature
          700: "#B45309",
          800: "#92400E",
          900: "#78350F",
          950: "#451A03",
          DEFAULT: "#D97706",
        },

        // Neutral: Warm Slate — premium, tactile, not corporate-gray
        neutral: {
          50: "#F8F7F5",
          100: "#F1EFEC",
          200: "#E5E2DC",
          300: "#D4CFC7",
          400: "#B8B0A6",
          500: "#8F8880",
          600: "#6B645C",
          700: "#504A43",
          800: "#3A342E",
          900: "#27221D",
          950: "#151210",
          DEFAULT: "#8F8880",
        },

        // Semantic
        success: {
          DEFAULT: "#16A34A",
          surface: "#F0FDF4",
          text: "#15803D",
        },
        warning: {
          DEFAULT: "#CA8A04",
          surface: "#FEFCE8",
          text: "#A16207",
        },
        error: {
          DEFAULT: "#DC2626",
          surface: "#FEF2F2",
          text: "#B91C1C",
        },
        info: {
          DEFAULT: "#2563EB",
          surface: "#EFF6FF",
          text: "#1D4ED8",
        },

        // Surfaces — mapped to CSS variables for dark mode switching
        background: "var(--color-background)",
        card: "var(--color-card)",
        "card-elevated": "var(--color-card-elevated)",
        sidebar: "var(--color-sidebar)",
        border: "var(--color-border)",
        "border-strong": "var(--color-border-strong)",
      },

      // ─── Typography ───────────────────────────────────────────────────────
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "sans-serif",
        ],
        display: [
          "Plus Jakarta Sans",
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "sans-serif",
        ],
        mono: [
          "JetBrains Mono",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Monaco",
          "Consolas",
          "monospace",
        ],
      },

      fontSize: {
        // Display — hero headlines
        display: ["3.5rem", { lineHeight: "1.1", letterSpacing: "-0.03em", fontWeight: "800" }],
        // Headings
        h1: ["2.5rem", { lineHeight: "1.15", letterSpacing: "-0.025em", fontWeight: "700" }],
        h2: ["2rem", { lineHeight: "1.2", letterSpacing: "-0.02em", fontWeight: "700" }],
        h3: ["1.5rem", { lineHeight: "1.25", letterSpacing: "-0.015em", fontWeight: "600" }],
        h4: ["1.25rem", { lineHeight: "1.3", letterSpacing: "-0.01em", fontWeight: "600" }],
        h5: ["1.125rem", { lineHeight: "1.35", letterSpacing: "-0.005em", fontWeight: "600" }],
        h6: ["1rem", { lineHeight: "1.4", letterSpacing: "0em", fontWeight: "600" }],
        // Body
        "body-lg": ["1.125rem", { lineHeight: "1.7", letterSpacing: "0em", fontWeight: "400" }],
        body: ["1rem", { lineHeight: "1.625", letterSpacing: "0em", fontWeight: "400" }],
        "body-sm": ["0.875rem", { lineHeight: "1.5", letterSpacing: "0em", fontWeight: "400" }],
        caption: ["0.75rem", { lineHeight: "1.4", letterSpacing: "0.01em", fontWeight: "500" }],
        overline: ["0.6875rem", { lineHeight: "1.3", letterSpacing: "0.1em", fontWeight: "600" }],
      },

      // ─── Spacing ──────────────────────────────────────────────────────────
      // Tailwind's default scale is kept; we add semantic aliases
      spacing: {
        // Safe area insets — used in mobile PWA
        "safe-top": "env(safe-area-inset-top)",
        "safe-bottom": "env(safe-area-inset-bottom)",
        "safe-left": "env(safe-area-inset-left)",
        "safe-right": "env(safe-area-inset-right)",
        // Bottom nav height + safe area
        "nav-bottom": "calc(3.5rem + env(safe-area-inset-bottom))",
        // Top nav height
        "nav-top": "4rem", // 64px
      },

      // ─── Border Radius ────────────────────────────────────────────────────
      // Override defaults to match design system
      borderRadius: {
        none: "0",
        sm: "6px",   // inputs, small badges
        DEFAULT: "10px", // buttons, tags
        md: "12px",  // cards, modals
        lg: "16px",  // large cards, bottom sheets
        xl: "20px",  // featured hero cards
        "2xl": "24px", // photo gallery frames
        "3xl": "32px", // use sparingly (e.g. hero search pill)
        full: "9999px", // pills, avatars
      },

      // ─── Box Shadows ──────────────────────────────────────────────────────
      boxShadow: {
        // Named semantic shadows
        card: "0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)",
        elevated: "0 4px 6px -1px rgba(0,0,0,0.07), 0 2px 4px -2px rgba(0,0,0,0.05)",
        modal: "0 20px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.08)",
        glow: "0 0 0 3px rgba(15,118,110,0.15), 0 4px 6px -1px rgba(0,0,0,0.07)",
        "glow-accent": "0 0 0 3px rgba(217,119,6,0.2), 0 4px 6px -1px rgba(0,0,0,0.07)",
        "glow-error": "0 0 0 3px rgba(220,38,38,0.12)",
        inset: "inset 0 1px 2px rgba(0,0,0,0.08)",
        // Dark mode variants (used via JS/CSS class toggle)
        "card-dark": "0 1px 3px rgba(0,0,0,0.25), 0 1px 2px rgba(0,0,0,0.2)",
        "elevated-dark": "0 4px 6px -1px rgba(0,0,0,0.3), 0 2px 4px -2px rgba(0,0,0,0.2)",
        "modal-dark": "0 20px 25px -5px rgba(0,0,0,0.4), 0 8px 10px -6px rgba(0,0,0,0.3)",
        // Remove default Tailwind shadows we won't use
        sm: "0 1px 2px rgba(0,0,0,0.05)",
        DEFAULT: "0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)",
        md: "0 4px 6px -1px rgba(0,0,0,0.07), 0 2px 4px -2px rgba(0,0,0,0.05)",
        lg: "0 10px 15px -3px rgba(0,0,0,0.08), 0 4px 6px -4px rgba(0,0,0,0.05)",
        xl: "0 20px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.08)",
        "2xl": "0 25px 50px -12px rgba(0,0,0,0.15)",
        inner: "inset 0 2px 4px rgba(0,0,0,0.06)",
        none: "none",
      },

      // ─── Keyframe Animations ──────────────────────────────────────────────
      keyframes: {
        // Skeleton shimmer
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        // Fade in + slide up (page/element entry)
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(16px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        // Fade in + slide down (dropdown, tooltip)
        "fade-down": {
          "0%": { opacity: "0", transform: "translateY(-8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        // Scale in (modal, popover)
        "scale-in": {
          "0%": { opacity: "0", transform: "scale(0.95)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        // Scale out
        "scale-out": {
          "0%": { opacity: "1", transform: "scale(1)" },
          "100%": { opacity: "0", transform: "scale(0.95)" },
        },
        // Slide up from bottom (bottom sheet)
        "slide-up": {
          "0%": { transform: "translateY(100%)" },
          "100%": { transform: "translateY(0)" },
        },
        // Slide down to bottom
        "slide-down": {
          "0%": { transform: "translateY(0)" },
          "100%": { transform: "translateY(100%)" },
        },
        // Pulse for loading/skeleton (gentler than Tailwind default)
        "pulse-gentle": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.5" },
        },
        // Spin (loading spinner)
        spin: {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
        // Success check draw
        "check-draw": {
          "0%": { strokeDashoffset: "100" },
          "100%": { strokeDashoffset: "0" },
        },
        // Count-up bounce (stat cards)
        "bounce-in": {
          "0%": { transform: "scale(0.8)", opacity: "0" },
          "60%": { transform: "scale(1.05)" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        // Infinite marquee (testimonial strip)
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
        // Gear spin (pull-to-refresh indicator)
        "gear-spin": {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
        // Ripple (button press feedback)
        ripple: {
          "0%": { transform: "scale(0)", opacity: "0.4" },
          "100%": { transform: "scale(4)", opacity: "0" },
        },
        // Notification dot pulse
        "dot-pulse": {
          "0%, 100%": { transform: "scale(1)", opacity: "1" },
          "50%": { transform: "scale(1.4)", opacity: "0.7" },
        },
        // Accordion open
        "accordion-down": {
          "0%": { height: "0", opacity: "0" },
          "100%": { height: "var(--radix-accordion-content-height)", opacity: "1" },
        },
        // Accordion close
        "accordion-up": {
          "0%": { height: "var(--radix-accordion-content-height)", opacity: "1" },
          "100%": { height: "0", opacity: "0" },
        },
      },

      // ─── Animation Utilities ──────────────────────────────────────────────
      animation: {
        // Skeleton shimmer
        shimmer: "shimmer 1.6s ease-in-out infinite",
        // Entries
        "fade-up": "fade-up 0.3s cubic-bezier(0,0,0.2,1) both",
        "fade-up-slow": "fade-up 0.5s cubic-bezier(0,0,0.2,1) both",
        "fade-down": "fade-down 0.2s cubic-bezier(0,0,0.2,1) both",
        "scale-in": "scale-in 0.25s cubic-bezier(0,0,0.2,1) both",
        "scale-out": "scale-out 0.2s cubic-bezier(0.4,0,1,1) both",
        "slide-up": "slide-up 0.35s cubic-bezier(0,0,0.2,1) both",
        "slide-down": "slide-down 0.3s cubic-bezier(0.4,0,1,1) both",
        // Ongoing
        "pulse-gentle": "pulse-gentle 2s cubic-bezier(0.4,0,0.6,1) infinite",
        spin: "spin 0.8s linear infinite",
        marquee: "marquee 40s linear infinite",
        "gear-spin": "gear-spin 1s ease-in-out infinite",
        "dot-pulse": "dot-pulse 1.5s ease-in-out infinite",
        // One-shot
        "bounce-in": "bounce-in 0.4s cubic-bezier(0.175,0.885,0.32,1.275) both",
        ripple: "ripple 0.6s linear",
        "accordion-down": "accordion-down 0.2s cubic-bezier(0,0,0.2,1)",
        "accordion-up": "accordion-up 0.15s cubic-bezier(0.4,0,1,1)",
      },

      // ─── Transition Timing ────────────────────────────────────────────────
      transitionTimingFunction: {
        smooth: "cubic-bezier(0.4, 0, 0.2, 1)",
        "ease-out-custom": "cubic-bezier(0, 0, 0.2, 1)",
        "ease-in-custom": "cubic-bezier(0.4, 0, 1, 1)",
        spring: "cubic-bezier(0.175, 0.885, 0.32, 1.275)",
        bounce: "cubic-bezier(0.34, 1.56, 0.64, 1)",
      },

      transitionDuration: {
        "50": "50ms",
        "150": "150ms",  // micro: hover colors
        "200": "200ms",  // micro: button press, card hover
        "250": "250ms",  // element: modal scale
        "300": "300ms",  // element: page transition, dropdown
        "350": "350ms",  // panel: bottom sheet
        "400": "400ms",  // panel: sidebar, page drawer
        "500": "500ms",  // slow: success animation, confetti
      },

      // ─── Z-Index Scale ────────────────────────────────────────────────────
      zIndex: {
        "0": "0",
        "10": "10",
        "20": "20",
        "30": "30",    // sticky filter bar
        "40": "40",    // sticky nav, bottom nav
        "50": "50",    // dropdowns, tooltips
        "60": "60",    // modals, sheets
        "70": "70",    // toasts/notifications
        "80": "80",    // full-screen overlays
        "90": "90",
        "100": "100",
      },

      // ─── Aspect Ratios ────────────────────────────────────────────────────
      aspectRatio: {
        "4/3": "4 / 3",
        "3/2": "3 / 2",
        "16/9": "16 / 9",
        "1/1": "1 / 1",
        "photo": "4 / 3",     // item photos
        "hero": "16 / 7",     // hero imagery
        "thumb": "1 / 1",     // thumbnail grid
      },

      // ─── Screen Breakpoints ───────────────────────────────────────────────
      screens: {
        xs: "375px",   // small mobile
        sm: "640px",   // large mobile / small tablet
        md: "768px",   // tablet
        lg: "1024px",  // laptop
        xl: "1280px",  // desktop
        "2xl": "1536px", // wide desktop
        // Custom breakpoints
        "mobile-lg": "430px",  // iPhone Pro Max
        tablet: "834px",       // iPad
        "desktop-sm": "1100px",
      },

      // ─── Max Width Utilities ──────────────────────────────────────────────
      maxWidth: {
        "container-sm": "640px",
        "container-md": "768px",
        "container-lg": "1024px",
        "container-xl": "1280px",
        "container-2xl": "1536px",
        prose: "65ch",
        "form-sm": "480px",   // checkout forms
        "form-md": "600px",   // wider forms
        "card-item": "360px", // max item card width
      },

      // ─── Min Height ───────────────────────────────────────────────────────
      minHeight: {
        "touch": "44px",   // WCAG minimum touch target
        "nav-bottom": "56px",
        "nav-top": "64px",
      },

      // ─── Min Width ────────────────────────────────────────────────────────
      minWidth: {
        "touch": "44px",
      },

      // ─── Backdrop Blur ────────────────────────────────────────────────────
      backdropBlur: {
        xs: "2px",
        sm: "4px",
        DEFAULT: "8px",
        md: "12px",
        lg: "16px",
        xl: "24px",
      },

      // ─── Background Image ─────────────────────────────────────────────────
      backgroundImage: {
        // Card gradient overlay for item cards
        "card-overlay": "linear-gradient(to top, rgba(0,0,0,0.6) 0%, transparent 60%)",
        // Hero section blend edge
        "hero-fade": "linear-gradient(to right, var(--color-background) 0%, transparent 100%)",
        // Shimmer gradient
        shimmer:
          "linear-gradient(90deg, var(--color-neutral-100) 25%, var(--color-neutral-50) 50%, var(--color-neutral-100) 75%)",
        // Subtle page grain texture (optional, CSS noise)
        "noise": "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.03'/%3E%3C/svg%3E\")",
      },

      // ─── Grid Template Columns ────────────────────────────────────────────
      gridTemplateColumns: {
        // Sidebar + content layout
        "sidebar-content": "240px 1fr",
        "sidebar-content-collapsed": "60px 1fr",
        // Map split view
        "list-map": "40% 1fr",
        // Item grid
        "items-sm": "repeat(1, 1fr)",
        "items-md": "repeat(2, 1fr)",
        "items-lg": "repeat(3, 1fr)",
        "items-xl": "repeat(4, 1fr)",
        // Booking page: form + sidebar
        "checkout": "1fr 380px",
      },

      // ─── Gradient Color Stops ─────────────────────────────────────────────
      gradientColorStops: {
        "primary-alpha-0": "rgba(15,118,110,0)",
        "primary-alpha-20": "rgba(15,118,110,0.2)",
        "dark-alpha-0": "rgba(0,0,0,0)",
        "dark-alpha-60": "rgba(0,0,0,0.6)",
      },
    },
  },

  plugins: [
    // Typography plugin for prose content
    // require("@tailwindcss/typography"),
    // Forms plugin (if not using custom form styles)
    // require("@tailwindcss/forms"),
    // Container queries
    // require("@tailwindcss/container-queries"),
  ],
};

export default config;
