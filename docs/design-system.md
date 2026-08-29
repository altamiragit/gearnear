# GearNear Design System
## Version 1.0 — Foundation

> *Premium traveler equipment rental. Equipment delivered to your hotel before you arrive.*

---

## Table of Contents

1. [Brand Identity](#1-brand-identity)
2. [Color Palette](#2-color-palette)
3. [Typography](#3-typography)
4. [Spacing & Layout](#4-spacing--layout)
5. [Animation & Motion](#5-animation--motion)
6. [Component Design Tokens](#6-component-design-tokens)
7. [Mobile-First PWA](#7-mobile-first-pwa)
8. [Iconography](#8-iconography)
9. [Photography & Imagery](#9-photography--imagery)
10. [Page-Level Design Specs](#10-page-level-design-specs)
11. [Design Files](#11-design-files)

---

## 1. Brand Identity

### Logo Concept

**Wordmark + Symbol lockup.**

The symbol is a **location pin whose interior negative space is a stylized cog** — the outer pin shape encodes "near you / delivered here"; the cog cutout encodes "gear / equipment." The cog has 6 teeth (not the mechanical 12) to keep it clean at small sizes. The pin is slightly taller than wide (ratio 1:1.4) with a rounded bottom point — approachable, not aggressive.

The wordmark uses **Plus Jakarta Sans ExtraBold** for "GEAR" and **Plus Jakarta Sans Regular** for "NEAR", the two words set in the same size but separated by 2px tracked letter spacing so the split reads immediately. Color split: "GEAR" in `#0F766E` (brand teal), "NEAR" in `#0F172A` (ink). In dark mode: "GEAR" stays teal, "NEAR" becomes `#F8FAFC`.

**Minimum size**: 24px symbol height. Below 24px, use wordmark only.

**SVG construction notes:**
- Pin outer path: standard location pin, `rx` on the circle top = 50%
- Cog inner path: 6-tooth gear, centered in pin circle, scaled to 55% of circle diameter
- Cog is punched as a compound path (fill-rule: evenodd), so it shows as transparent — works on any background
- Brand symbol alone (no wordmark) is used as app icon, favicon, and loading screen

### Tagline

**"Everything you need, waiting when you land."**

Alternatives by context:
- Short form (badge, nav): *"Gear, delivered."*
- App store / SEO: *"Rent travel gear delivered to your hotel."*
- B2B / supplier onboarding: *"Your equipment, their adventure."*

### Brand Voice

Three adjectives: **Confident. Warm. Frictionless.**

| Adjective | In practice |
|-----------|-------------|
| **Confident** | Short declarative sentences. No hedging language ("might", "could", "try"). State the benefit directly. |
| **Warm** | First-person "we", second-person "you". Celebrate milestones (first booking, first rental). Friendly error messages — never blame the user. |
| **Frictionless** | Remove unnecessary words. Every empty state has a clear action. Never leave the user wondering what to do next. |

**Copy don'ts**: No startup jargon ("seamlessly", "leverage", "ecosystem"). No legal-sounding copy outside legal pages. No passive voice in CTA buttons.

---

## 2. Color Palette

### Design Rationale

**Primary — Deep Teal (`#0F766E` family)**
Teal occupies the intersection of blue (trust, reliability, technology) and green (go, nature, positive action). It reads as distinctively modern — not the generic corporate blue of Stripe or the saturated teal of old Spotify. Deep teal specifically signals premium quality and is rare enough in the rental/travel space to be ownable. It pairs cleanly with warm neutrals for approachability.

**Accent — Warm Amber (`#D97706` family)**
Amber is used exclusively for CTAs, highlights, and conversion moments. The psychology is urgency without aggression — it's the color of sunlight, of warmth, of "go." Against teal it creates a complementary split (blue-green vs orange-yellow on the wheel) that is visually vibrant but not garish. Amber also resonates with travel: golden-hour shots, hotel lobbies, taxi cabs.

**Neutral — Warm Slate**
Pure grays feel cold and corporate. Warm slate (slightly shifted toward the brown-yellow axis) gives the UI a tactile, almost-papery quality that makes it feel premium and physical — appropriate for a service about real, tangible objects.

### Full Palette — Tailwind Custom Colors

```
primary (Teal):
  50:  #F0FDFA
  100: #CCFBF1
  200: #99F6E4
  300: #5EEAD4
  400: #2DD4BF
  500: #14B8A6
  600: #0D9488
  700: #0F766E   ← brand signature
  800: #115E59
  900: #134E4A
  950: #042F2E

accent (Amber):
  50:  #FFFBEB
  100: #FEF3C7
  200: #FDE68A
  300: #FCD34D
  400: #FBBF24
  500: #F59E0B
  600: #D97706   ← CTA signature
  700: #B45309
  800: #92400E
  900: #78350F
  950: #451A03

neutral (Warm Slate):
  50:  #F8F7F5
  100: #F1EFEC
  200: #E5E2DC
  300: #D4CFC7
  400: #B8B0A6
  500: #8F8880
  600: #6B645C
  700: #504A43
  800: #3A342E
  900: #27221D
  950: #151210

semantic:
  success:  #16A34A  (green-600, accessible on white at 4.8:1)
  warning:  #CA8A04  (yellow-600)
  error:    #DC2626  (red-600)
  info:     #2563EB  (blue-600)

  success-surface: #F0FDF4
  warning-surface: #FEFCE8
  error-surface:   #FEF2F2
  info-surface:    #EFF6FF

surface (light mode):
  background:      #FAFAF9   (warm off-white, NOT pure white)
  card:            #FFFFFF
  card-elevated:   #FFFFFF   (shadow distinguishes, not color)
  sidebar:         #F4F3F0
  border:          #E5E2DC   (neutral-200)
  border-strong:   #D4CFC7   (neutral-300)

surface (dark mode):
  background:      #0F0E0C
  card:            #1C1A17
  card-elevated:   #242119
  sidebar:         #171512
  border:          #2D2A25
  border-strong:   #3D3930
  text-primary:    #F0EDE8
  text-secondary:  #A09890
  text-muted:      #6B645C
```

### Dark Mode Palette

Dark mode uses `[data-theme="dark"]` on `<html>`. It is a true dark, not a gray — the backgrounds are near-black with a warm brown undertone, preventing the cold "white text on charcoal" feeling. Teal stays at `primary-500` (#14B8A6) in dark mode (lightened one stop from the dark-mode primary-700) so it remains accessible. Amber CTA stays at `accent-400` (#FBBF24) — slightly lighter to maintain contrast on dark backgrounds.

---

## 3. Typography

### Font Selection

**Heading font: Plus Jakarta Sans**
- Source: Google Fonts
- Weights used: 600 (SemiBold), 700 (Bold), 800 (ExtraBold)
- Rationale: Geometric sans-serif with humanist warmth. The slightly rounded terminals prevent the coldness of pure geometric fonts (Futura, Nunito) while the geometric skeleton keeps it modern and confident. Used by Linear-adjacent tools. Highly legible at all sizes. Wide character width makes short headings feel substantial.

**Body font: Inter**
- Source: Google Fonts / system stack
- Weights used: 400 (Regular), 500 (Medium), 600 (SemiBold)
- Rationale: The definitive screen-reading typeface. Optimized for 14–16px, exceptional hinting, neutral enough not to compete with Plus Jakarta Sans headings. Used by Vercel, Linear, Notion — the trust signal of "serious product."

**Mono font: JetBrains Mono**
- Source: Google Fonts
- Weight: 400 (Regular), 500 (Medium)
- Rationale: Used for booking reference numbers, equipment serial numbers, promo codes. Slightly wider than alternatives, making 8–12 char codes read as clear units. The ligatures (disabled for codes) make it feel crafted.

### Type Scale

| Token | Size | Line Height | Weight | Letter Spacing | Usage |
|-------|------|-------------|--------|----------------|-------|
| `display` | 3.5rem (56px) | 1.1 | 800 | -0.03em | Hero headline |
| `h1` | 2.5rem (40px) | 1.15 | 700 | -0.025em | Page titles |
| `h2` | 2rem (32px) | 1.2 | 700 | -0.02em | Section titles |
| `h3` | 1.5rem (24px) | 1.25 | 600 | -0.015em | Card titles, subsections |
| `h4` | 1.25rem (20px) | 1.3 | 600 | -0.01em | Sidebar headers, labels |
| `h5` | 1.125rem (18px) | 1.35 | 600 | -0.005em | Small section headers |
| `h6` | 1rem (16px) | 1.4 | 600 | 0 | Fine-grained labels |
| `body-lg` | 1.125rem (18px) | 1.7 | 400 | 0 | Landing page body copy |
| `body` | 1rem (16px) | 1.625 | 400 | 0 | Default body text |
| `body-sm` | 0.875rem (14px) | 1.5 | 400 | 0 | Secondary info, metadata |
| `caption` | 0.75rem (12px) | 1.4 | 500 | 0.01em | Labels, badges, timestamps |
| `overline` | 0.6875rem (11px) | 1.3 | 600 | 0.1em | Category tags (uppercase) |

**Heading font is Plus Jakarta Sans. Body is Inter. Mono is JetBrains Mono.**

### Responsive Typography

Mobile scales down by one step: `display` → `h1` size, `h1` → `h2` size, etc. Implemented via Tailwind `clamp()` or breakpoint variants.

---

## 4. Spacing & Layout

### Grid System

- **Columns**: 12 on desktop, 4 on mobile, 8 on tablet
- **Gutter**: 24px (desktop), 16px (mobile)
- **Max-width containers**:
  - `container-sm`: 640px — narrow forms, checkout
  - `container-md`: 768px — article, item detail text column
  - `container-lg`: 1024px — standard page content
  - `container-xl`: 1280px — dashboard, search results
  - `container-2xl`: 1536px — full-bleed supplier dashboard

### Canonical Spacing Values

The design uses an 8px base unit. "Canonical" Tailwind values:

| Purpose | Tailwind | px |
|---------|----------|----|
| Micro gap (icon to label) | `gap-1` / `space-x-1` | 4px |
| Tight (badge padding) | `px-2 py-1` | 8px × 4px |
| Component internal | `p-3` / `gap-3` | 12px |
| Default component | `p-4` / `gap-4` | 16px |
| Card padding | `p-5` | 20px |
| Section internal gap | `gap-6` | 24px |
| Card grid gap | `gap-6` | 24px |
| Section padding (y) | `py-12` / `py-16` | 48–64px |
| Page section gap | `space-y-16` | 64px |
| Hero padding | `py-24` | 96px |

### Border Radius System

**Rounded, not sharp. Pill for pills, not buttons.**

| Token | Value | Usage |
|-------|-------|-------|
| `rounded-sm` | 6px | Input fields, small badges |
| `rounded` (default override) | 10px | Buttons, tags |
| `rounded-md` | 12px | Cards, modals |
| `rounded-lg` | 16px | Large cards, bottom sheets |
| `rounded-xl` | 20px | Featured hero cards |
| `rounded-2xl` | 24px | Photo gallery frames |
| `rounded-full` | 9999px | Pills, avatars, toggle |

**Rule**: Never use `rounded-none` in product UI except for full-bleed images. Never use `rounded-3xl` or larger — it reads as toy-like.

### Shadow System

```
shadow-card:
  0 1px 3px rgba(0,0,0,0.06),
  0 1px 2px rgba(0,0,0,0.04)

shadow-elevated:
  0 4px 6px -1px rgba(0,0,0,0.07),
  0 2px 4px -2px rgba(0,0,0,0.05)

shadow-modal:
  0 20px 25px -5px rgba(0,0,0,0.1),
  0 8px 10px -6px rgba(0,0,0,0.08)

shadow-glow:
  0 0 0 3px rgba(15,118,110,0.15),
  0 4px 6px -1px rgba(0,0,0,0.07)
  (used for focus rings and brand-highlighted cards)

shadow-inset:
  inset 0 1px 2px rgba(0,0,0,0.08)
  (used inside input fields — gives depth)
```

Dark mode shadows shift to rgba(0,0,0,0.25+) and may add a subtle 1px border stroke (`border border-neutral-800`) since shadow perception drops on dark backgrounds.

---

## 5. Animation & Motion

### Motion Philosophy

GearNear motion is **purposeful and swift**. It should feel like a well-made app — responsive, never sluggish, never gratuitous. The test: if removing an animation makes the interface feel jarring, it belongs. If removing it is unnoticeable, cut it.

**Three motion tiers:**
1. **Micro** (0–150ms): Hover states, button presses, color transitions, focus rings
2. **Element** (200–350ms): Cards entering, tooltips, dropdowns, badges
3. **Page/Panel** (350–500ms): Route transitions, modals, bottom sheets, sidebars

### Easing Tokens

```css
--ease-smooth:    cubic-bezier(0.4, 0, 0.2, 1);   /* Material standard — general purpose */
--ease-out:       cubic-bezier(0, 0, 0.2, 1);      /* Elements entering the screen */
--ease-in:        cubic-bezier(0.4, 0, 1, 1);      /* Elements leaving the screen */
--ease-spring:    cubic-bezier(0.175, 0.885, 0.32, 1.275); /* Playful — success, confetti, badge pop */
--ease-bounce:    cubic-bezier(0.34, 1.56, 0.64, 1);       /* Subtle bounce for card hover lift */
```

### Key Animation Patterns (Framer Motion)

**Page transitions** (route change):
```js
// Fade + slight upward translate
initial:   { opacity: 0, y: 12 }
animate:   { opacity: 1, y: 0 }
exit:      { opacity: 0, y: -8 }
transition: { duration: 0.3, ease: [0, 0, 0.2, 1] }
```

**Card hover — lift + shadow:**
```js
whileHover: {
  y: -4,
  boxShadow: "0 12px 24px -4px rgba(0,0,0,0.12)",
  transition: { duration: 0.2, ease: [0.175, 0.885, 0.32, 1.275] }
}
```

**Button press:**
```js
whileTap: { scale: 0.97, transition: { duration: 0.1 } }
```

**Modal enter (desktop — center):**
```js
initial:   { opacity: 0, scale: 0.95 }
animate:   { opacity: 1, scale: 1 }
exit:      { opacity: 0, scale: 0.95 }
transition: { duration: 0.25, ease: [0, 0, 0.2, 1] }
// Backdrop: opacity 0 → 1 over 200ms
```

**Bottom sheet enter (mobile):**
```js
initial:   { y: "100%" }
animate:   { y: 0 }
exit:      { y: "100%" }
transition: { type: "spring", damping: 30, stiffness: 300 }
```

**Skeleton shimmer:**
```css
@keyframes shimmer {
  0%   { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}
background: linear-gradient(
  90deg,
  var(--neutral-100) 25%,
  var(--neutral-50) 50%,
  var(--neutral-100) 75%
);
background-size: 200% 100%;
animation: shimmer 1.6s ease-in-out infinite;
```

**Success confetti:**
Framer Motion `AnimatePresence` with 40–60 individual `motion.div` particles. Each particle: random initial position at center, random velocity vector (spread: ±120px x, -200 to -50px y), rotation 0→360, scale 1→0, duration 0.8–1.4s, ease-in. Colors: `accent-400`, `primary-500`, `neutral-200`, white.

**List stagger (search results loading):**
```js
container: { transition: { staggerChildren: 0.05 } }
item: { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 } }
```

**Number counter (stat cards):**
Framer Motion `useSpring` on a numeric value. Spring config: `{ stiffness: 80, damping: 20 }`. Renders via `useTransform` to always show integer.

---

## 6. Component Design Tokens

### Buttons

**Sizes:**
| Size | Height | Padding | Font | Icon |
|------|--------|---------|------|------|
| `sm` | 32px | `px-3 py-1.5` | 13px/medium | 14px |
| `md` | 40px | `px-4 py-2` | 14px/medium | 16px |
| `lg` | 48px | `px-6 py-3` | 16px/semibold | 18px |
| `xl` | 56px | `px-8 py-4` | 18px/semibold | 20px |

**Variants:**

`primary` (filled):
- Background: `primary-700` (#0F766E)
- Text: white
- Hover: `primary-800` + `shadow-elevated`
- Active/pressed: `primary-900` + scale 0.97
- Disabled: `neutral-200` bg, `neutral-400` text, no shadow, `cursor-not-allowed`
- Loading: white spinner (16px, 2px stroke) replaces label; button width locked (no layout shift)
- Border-radius: `rounded` (10px)

`secondary` (outlined):
- Background: transparent
- Border: 1.5px `primary-700`
- Text: `primary-700`
- Hover: `primary-50` bg
- Active: `primary-100` bg

`ghost`:
- No border, no background
- Text: `neutral-700`
- Hover: `neutral-100` bg
- Active: `neutral-200` bg

`accent` (CTA — use sparingly):
- Background: `accent-600` (#D97706)
- Text: white
- Hover: `accent-700`
- This is the button for the primary revenue conversion action only (Book Now, Reserve, Complete Booking)

`destructive`:
- Background: `error` (#DC2626) at full opacity
- Text: white
- Hover: `#B91C1C`
- Use only for irreversible actions (Cancel Booking, Delete Listing)

**Loading pattern:** `<Loader2 className="animate-spin" />` from Lucide, 16px, white, centered. Width of button frozen via `min-w-[button-current-width]` to prevent layout shift. Label hidden with `sr-only` span retained for accessibility.

### Cards

**Item Card (browse grid):**
- Photo: aspect ratio **4:3** (more generous vertical view than 16:9 — shows more of physical equipment)
- Photo container: `rounded-lg` (16px) overflow hidden
- Gradient overlay: bottom 40% of photo, `linear-gradient(to top, rgba(0,0,0,0.6), transparent)` — title text floats here
- Title: body-sm/semibold, white, bottom-left, 2-line max with `line-clamp-2`
- Rating badge: top-right corner, `rounded` (10px), `bg-white/90` backdrop, `text-neutral-900`, star icon `accent-400`, font caption/semibold — e.g. `★ 4.8`
- Price: bottom-right, white, body-sm/semibold
- Category tag: top-left, `rounded-sm` pill, `bg-primary-700/80` backdrop, overline/uppercase, white
- Hover: `shadow-elevated` + lift 4px (Framer Motion)
- Availability indicator: subtle green dot on category tag when available now

**Booking Card:**
- `rounded-md` (12px), `shadow-card`, `bg-card`
- Top: large booking ref in `mono` font, status badge right-aligned
- Middle: item photo thumbnail (64×64, `rounded-sm`) + item name + date range
- Bottom: total amount (h4) + primary action button right-aligned
- Left accent bar: 4px wide, full height, color coded by status (see Badge section)

**Stat Card (supplier dashboard):**
- `rounded-md`, `shadow-card`, `bg-card`
- Icon in `primary-100` circle (48px), icon `primary-700` 24px
- Label: body-sm/medium, `neutral-500`
- Value: h2/bold, `neutral-900`
- Delta indicator: caption, green (`success`) for positive, red (`error`) for negative, arrow icon

### Inputs

**Default:**
- Height: 40px (md), 48px (lg)
- Border: 1.5px `neutral-300`
- Background: `card` (#FFFFFF)
- Border-radius: `rounded-sm` (6px)
- Padding: `px-3.5`
- Font: body, `neutral-900`
- Placeholder: `neutral-400`
- Transition: border-color 150ms, box-shadow 150ms

**Focus:**
- Border: 1.5px `primary-700`
- Box-shadow: `0 0 0 3px rgba(15,118,110,0.15)` (`shadow-glow`)

**Error:**
- Border: 1.5px `error`
- Box-shadow: `0 0 0 3px rgba(220,38,38,0.12)`
- Helper text: `error` color, caption size, with `AlertCircle` icon 14px

**Disabled:**
- Background: `neutral-50`
- Border: `neutral-200`
- Text: `neutral-400`
- `cursor-not-allowed`

### Badge / Pill

Status colors for bookings:

| Status | Background | Text | Dot color |
|--------|-----------|------|-----------|
| `draft` | `neutral-100` | `neutral-600` | `neutral-400` |
| `pending` | `accent.50` (#FFFBEB) | `accent-700` | `accent-500` |
| `confirmed` | `info-surface` | `blue-700` | `blue-500` |
| `active` | `success-surface` | `green-700` | `success` |
| `completed` | `primary-50` | `primary-700` | `primary-500` |
| `cancelled` | `error-surface` | `red-700` | `error` |
| `disputed` | `warning-surface` | `yellow-700` | `warning` |

Badge anatomy: 6px dot + 6px gap + label text in `caption`/semibold, `px-2.5 py-1`, `rounded-full`.

### Navigation

**Top Nav (desktop):**
- Height: 64px
- Background: `bg-card/80` with `backdrop-blur-md` — frosted glass effect
- `border-b border-neutral-200/60`
- `sticky top-0 z-40`
- Left: GearNear logo lockup
- Center: city selector ghost button (shows current city + ChevronDown, opens city picker modal)
- Right: Search icon → Browse, Notifications bell with unread dot, Avatar (dropdown: My Bookings, My Listings, Settings, Sign Out)
- Active nav items: `text-primary-700` with 2px bottom border `primary-700`

**Bottom Tab Bar (mobile PWA — renter):**
- Height: 56px + `env(safe-area-inset-bottom)`
- Background: `bg-card/90` `backdrop-blur-md`
- `border-t border-neutral-200/60`
- `fixed bottom-0 left-0 right-0 z-40`
- 5 tabs: Home (house), Browse (search), Bookings (calendar), Inbox (message-square), Account (user)
- Active: icon `primary-700`, label `primary-700` caption/semibold, active indicator: 2px top border
- Inactive: icon `neutral-400`, label `neutral-500`

**Bottom Tab Bar (mobile PWA — supplier):**
- 5 tabs: Dashboard (bar-chart-2), Listings (package), Bookings (calendar-check), Inbox (message-square), Account (user)

**Sidebar (supplier admin — desktop):**
- Width: 240px collapsed to 60px icon-only
- Background: `bg-sidebar`
- `border-r border-neutral-200`
- Logo at top (full lockup at 240px, icon-only at 60px)
- Nav items: icon 20px + label body-sm/medium, `py-2.5 px-3`, `rounded` hover
- Active: `bg-primary-50`, `text-primary-700`, icon `primary-700`
- Bottom: Settings + user avatar + collapse toggle

### Modal / Sheet

**Modal (desktop center):**
- Backdrop: `fixed inset-0 bg-neutral-900/50 backdrop-blur-sm z-50`
- Container: `bg-card rounded-md shadow-modal`, centered via flex, `max-w-lg w-full mx-4`
- Header: `px-6 pt-6`, title `h4`, close button top-right (`rounded-sm` ghost, `X` icon 20px)
- Body: `px-6 py-4`
- Footer: `px-6 pb-6 flex justify-end gap-3`

**Bottom Sheet (mobile):**
- Full-width, slide up from bottom
- `rounded-t-2xl` (24px top corners only)
- Handle bar: 32px × 4px, `bg-neutral-300`, centered at top, `mt-3 mb-4`
- `bg-card`, `shadow-modal`
- Swipe-down to dismiss (Framer Motion `drag="y"` with `dragConstraints`)

### Skeleton Loader

All skeletons use:
- `bg-neutral-100` base
- `rounded` matching the element they represent
- Shimmer animation (see Section 5)
- For cards: photo skeleton (4:3 aspect, `rounded-lg`), title skeleton (70% width, 14px height), price skeleton (30% width)
- Stagger: skeletons appear immediately; real content fades in with 200ms ease-out

---

## 7. Mobile-First PWA

### Bottom Navigation — Renter (5 tabs)
1. **Home** — `Home` icon — city landing, featured categories, recent browsing
2. **Browse** — `Search` icon — full search with filters
3. **Bookings** — `CalendarCheck` icon — upcoming + past bookings (primary action tab)
4. **Inbox** — `MessageSquare` icon — supplier/renter messaging + notifications
5. **Account** — `UserCircle` icon — profile, payment methods, settings

### Bottom Navigation — Supplier (5 tabs)
1. **Dashboard** — `BarChart2` icon — revenue summary, pending actions
2. **Listings** — `Package` icon — manage equipment listings
3. **Bookings** — `CalendarCheck` icon — incoming bookings, manage calendar
4. **Inbox** — `MessageSquare` icon — renter communications
5. **Account** — `UserCircle` icon — business profile, payouts, settings

### Safe Area Insets
```css
.bottom-nav {
  padding-bottom: calc(0.75rem + env(safe-area-inset-bottom));
}
.page-content {
  padding-bottom: calc(56px + env(safe-area-inset-bottom) + 1rem);
}
/* Top notch handled by sticky nav with pt-safe */
```

### Touch Targets
- All interactive elements: minimum 44×44px touch target
- Achieved via `min-h-[44px] min-w-[44px]` or invisible padding on smaller visual elements
- Tap highlight: `webkit-tap-highlight-color: transparent` + custom focus ring

### Swipe Gestures
- **Booking card list**: swipe left reveals Quick Actions (Cancel, Message, Share) — `react-swipeable` or Framer Motion drag
- **Photo gallery (item detail)**: swipe left/right between photos, swipe up to see full description
- **Bottom sheet**: swipe down to dismiss (drag threshold: 100px or velocity > 500px/s)
- **Browse map/list toggle**: swipe between views (Framer Motion `AnimatePresence` with `x` direction)

### Pull-to-Refresh
- `react-pull-to-refresh` or custom implementation
- Trigger: 64px overscroll downward
- Indicator: GearNear gear icon rotates (120° arc, 800ms ease) while fetching
- Complete: icon check-marks, bounces back up, content re-renders with stagger

---

## 8. Iconography

### Library: Lucide React

All icons from `lucide-react`. Version-locked in `package.json`. Benefits: tree-shakeable, consistent 2px stroke, perfect SVG paths, `shadcn/ui` compatible.

### Sizing Conventions

| Size | Usage |
|------|-------|
| 16px (`size-4`) | Inline with body text, input adornments, badge icons, caption-level |
| 20px (`size-5`) | Navigation, button icons, list items |
| 24px (`size-6`) | Section headers, feature callouts, stat card icons |
| 32px (`size-8`) | Empty state illustrations (paired with illustration, not standalone) |
| 48px (`size-12`) | Onboarding steps, large feature icons |

### Stroke Width
- Default: `strokeWidth={1.5}` for 20px+ icons (feels premium, not heavy)
- `strokeWidth={2}` for 16px icons (thicker compensates for small size)
- Never use `strokeWidth={1}` — too fragile at screen resolution

### Key Icons by Section

| Section | Icon | Lucide name |
|---------|------|-------------|
| Navigation: Home | House | `Home` |
| Navigation: Browse | Magnifying glass | `Search` |
| Navigation: Bookings | Calendar with check | `CalendarCheck` |
| Navigation: Inbox | Chat bubble | `MessageSquare` |
| Navigation: Account | User circle | `UserCircle` |
| Equipment: Tech | Monitor | `Monitor` |
| Equipment: Baby | Baby stroller | `Baby` |
| Equipment: Outdoor | Mountain | `Mountain` |
| Equipment: Sports | Activity | `Activity` |
| Equipment: Audio | Headphones | `Headphones` |
| Trust: Verified | Shield with check | `ShieldCheck` |
| Trust: Star rating | Star | `Star` |
| Delivery: Delivered | Package with check | `PackageCheck` |
| Delivery: In transit | Truck | `Truck` |
| Status: Success | Check circle | `CheckCircle2` |
| Status: Warning | Alert triangle | `AlertTriangle` |
| Status: Error | Alert circle | `AlertCircle` |

### Custom Icons (SVG)
One custom icon is needed beyond Lucide:

**GearPin** (the brand symbol):
- Location pin outer shape, cog punched as negative space interior
- Provided in SVG as `<path>` compound path with `fill-rule="evenodd"`
- Available at 16, 20, 24, 32, 48px (separate optimized paths, not scaled)
- Used as: favicon, app icon, loading screen, map pin in search map view

---

## 9. Photography & Imagery

### Item Photography

**Aspect ratio: 4:3**
Rationale: Equipment is often taller or squarer than wide. 16:9 crops monitor stands oddly, cuts off baby stroller wheels. 4:3 gives more breathing room for the product. It also means more vertical scroll per row in browse grids — users see more items on first load.

**Photo treatment:**
- Slight warm grade: +5 temperature, +3 tint, -3 highlights (subtle golden warmth, not Instagram-filtered)
- Background: neutral (warm white, light gray, or lifestyle context)
- Minimum: 800×600px. Recommended: 1200×900px, compressed to <200KB via WebP
- Multiple angles required for listing creation: min 3 photos (front, detail, in-use/context)
- Forbidden: watermarks, heavy filters, obvious stock-photo staging

### Empty States

**Style: Friendly geometric line art** (not realistic illustration, not abstract blobs).

Characteristics:
- Thin strokes (`strokeWidth={1.5}`) in `primary-300` and `neutral-300`
- Minimal fill — `primary-50` and `neutral-100` for very light shapes only
- One focal element (magnifying glass with no results, empty calendar, a box being delivered)
- Friendly humanoid only for auth/onboarding — elsewhere, prefer objects
- Caption below illustration in `neutral-500` body-sm
- CTA button always present (never a dead-end empty state)

Examples:
- No search results: magnifying glass + wavy road icon + "Try a different city or date"
- No bookings: calendar icon + small suitcase + "Your adventures start here" + Browse CTA
- No listings (supplier): empty shelf with one box + "List your first item, earn today" + Add Listing CTA

### Hero / Landing

**Imagery direction:**
- A traveler at a hotel desk with a 27" external monitor connected to their laptop — window behind showing a city skyline, warm late-afternoon light
- Parents in a hotel room, baby in a gear-branded high chair, both parents relaxed (the gear solved the problem)
- Digital nomad working at a co-working hotel, dual monitors, clean desk
- NOT: cheesy stock photo family, airplane shots, luggage clichés

**Hero treatment:**
- Photo in right column (60% width desktop), cropped to aspect fit
- Left column: white/dark background, no image — keeps text readable
- Subtle warm photo vignette: `box-shadow: inset -120px 0 80px var(--color-background)` on photo to blend edge

---

## 10. Page-Level Design Specs

### A. Landing Page

**Hero Section:**
- Full viewport height (100svh) on desktop
- Two-column: left 55% / right 45%
- Left: vertically centered content
  - Overline: `overline` uppercase, `primary-700`, "Gear rental, reimagined"
  - Headline: `display` (56px), tight, 2 lines max — "Everything you need, waiting when you land."
  - Subheadline: `body-lg`, `neutral-600`, single line — "Monitors, baby gear, sports kit — delivered to your hotel."
  - Search bar CTA: pill-shaped compound input (48px height, `rounded-full`, `shadow-elevated`)
    - City picker (left cell with MapPin icon, `border-r border-neutral-200`)
    - Date range (center cell)
    - Search button (right: `accent` filled, `rounded-full`, "Find Gear" label + Search icon)
  - Trust badges row below CTA: 3 small pills — "✓ 500+ suppliers", "✓ 40+ cities", "★ 4.9 avg"
- Right: lifestyle photo (see Photography section), `rounded-2xl` cropped, slight warm overlay

**How It Works (3 steps):**
- Section `py-20`, `bg-neutral-50`
- Center-aligned section header `h2`, subheadline `body-lg neutral-500`
- 3-column card row (1-col stack on mobile)
- Each step: numbered circle (32px, `primary-700` bg, white number, `rounded-full`), icon below (48px `primary-100` bg), `h4` title, `body-sm neutral-600` description
- Step numbers connect with dashed line on desktop (`border-dashed border-neutral-300`)

**Featured Categories:**
- `py-16`
- Section header left-aligned with "Browse by type" + "See all →" link right
- Horizontal scroll row on mobile, 4-column grid on desktop
- Category cards: 1:1 aspect, `rounded-xl`, gradient overlay, category name + item count
- Category photos: editorial-style lifestyle context (not plain white background)

**Trust Signals:**
- `py-16 bg-card`
- Animated counters: 3 large stats (`display` size, `primary-700`) — "500+ suppliers", "40+ cities", "98% on-time delivery"
- Below stats: logo strip of recognizable hotel chains (Marriott, Hilton, IHG style) with "Trusted at these properties" caption

**Testimonial Strip:**
- `py-16`
- Infinite horizontal scroll (CSS animation, pauses on hover)
- Cards: `shadow-card rounded-md`, quote text `body`, 5-star row, avatar + name + booking category
- 6 cards, duplicated for infinite loop

**Footer:**
- `bg-neutral-900`, white/neutral-400 text
- 4-column grid: Brand (logo + tagline + social icons), Renters (Browse, How it works, Pricing), Suppliers (List your gear, Supplier portal, Earnings), Company (About, Blog, Careers, Press)
- Bottom bar: copyright + Privacy + Terms + Cookie settings

---

### B. Browse / Search Results

**Sticky Filter Bar:**
- `sticky top-[64px] z-30` (below main nav)
- `bg-card/80 backdrop-blur-md border-b border-neutral-200/60`
- `height: 56px`
- Left to right: City pill (current city, editable), | divider, Dates pill, | divider, Category dropdown, | divider, Price range pill, | divider, More Filters button (shows count badge when active)
- All filters: ghost pill buttons (`rounded-full border border-neutral-200 px-4 py-1.5 text-sm`)
- Active filter: `bg-primary-50 border-primary-700 text-primary-700`
- Right: Map toggle button (Map icon, "Show map" / "Hide map")

**Item Grid:**
- **Uniform card grid, not masonry** — masonry creates visual chaos for equipment (not editorial content). Clean 3-col desktop, 2-col tablet, 1-col mobile.
- `gap-6`, cards equal height per row
- Item count + sort dropdown above grid ("128 results · Sort: Relevance ▾")

**Map Split View:**
- Left panel: 40% width, scrollable results list (condensed card view, 1-col)
- Right panel: 60% width, `sticky` map (Mapbox or Google Maps, `primary-700` custom pin markers, `rounded-xl`)
- Selected item: pin enlarges + card in left panel highlights with `shadow-glow`

**Item Card Hover States (desktop):**
- `y: -4px` lift, `shadow-elevated`
- Photo brightens 3% (`brightness-105`)
- Quick-action row fades in at card bottom: "♡ Save" and "⤢ Preview" ghost buttons
- Cursor: `pointer`

---

### C. Item Detail

**Photo Gallery:**
- Full-width at top, `max-h-[520px]`, overflow hidden, `rounded-2xl` on desktop, square crop on mobile
- Primary photo: large, click to open lightbox
- Thumbnail strip below: 5 thumbnails, `4:3` aspect, `rounded`, active has `ring-2 ring-primary-700`
- Left/right arrows overlaid: `rounded-full bg-white/80 shadow-card`, 40×40px, hidden until hover
- Mobile: swipeable photo strip, swipe indicator dots below

**Sticky Booking Sidebar (desktop):**
- `sticky top-[80px]`, `max-h-[calc(100vh-96px)]`, `overflow-y-auto`
- `rounded-md shadow-elevated bg-card`, `p-5`
- Price: `h2` bold + `/day` `body neutral-500`
- Date picker: inline `<input type="date">` styled pair (pickup/return)
- Quantity selector: stepper (minus/plus with 40×40 touch targets, value centered)
- Subtotal breakdown: pickup fee, rental days × rate, platform fee (expandable toggle)
- Total: `h3 bold text-neutral-900`, `border-t mt-4 pt-4`
- CTA: `accent` button, full-width, `lg` size, "Reserve Now"
- Below CTA: "Free cancellation up to 48h" small `caption neutral-500 ShieldCheck icon`

**Bottom Sheet Booking (mobile):**
- Fixed bottom: summary bar shows price/day + "Reserve" accent button (not full sheet)
- Tap "Reserve" → full bottom sheet slides up with complete booking form
- Sheet is `h-[90vh]` with handle, scrollable interior

**Specs Accordion:**
- Clean `border-b border-neutral-100` dividers
- `ChevronRight` rotates to `ChevronDown` on open (150ms)
- Sections: Technical Specs, Included Accessories, Delivery Notes, Cancellation Policy

**Supplier Card:**
- `rounded-md border border-neutral-200 p-4`
- Avatar 48px `rounded-full`, Name `h5`, verified badge (`ShieldCheck primary-700` 16px inline)
- Stats: response rate, response time, member since, total bookings
- "Contact Supplier" ghost button

**Reviews Section:**
- Overall score: `display h3 bold`, star row, count `body-sm neutral-500`
- Distribution bars: 5–1 star, bar `bg-primary-700 rounded-full` fills to percentage, `h-2`
- Individual reviews: avatar + name + date + star row + review text, `border-b border-neutral-100`
- Load more: ghost button "Show 10 more reviews"

**Availability Calendar:**
- Inline monthly calendar with availability color coding
- Available days: white with hover `bg-primary-50`
- Booked days: `bg-neutral-100 text-neutral-400 cursor-not-allowed`
- Selected range: `bg-primary-700 text-white` (start/end), `bg-primary-100` (middle days)

---

### D. Checkout / Payment

**Multi-Step Indicator:**
- `sticky top-[64px]`, horizontal steps
- 4 steps: Dates → Delivery → Payment → Confirm
- Active step: filled `primary-700` circle + `text-primary-700` label
- Completed step: check icon in `success` green circle
- Inactive: `neutral-200` circle + `neutral-400` label
- Progress bar connecting steps: `bg-neutral-200` track, `bg-primary-700` fill, animates right on step advance

**Order Summary Panel (right sidebar desktop / top card mobile):**
- `rounded-md shadow-card bg-card p-5`
- Item thumbnail (64px, `rounded`), item name `h5`, date range `body-sm neutral-500`
- Line items: base rental, delivery fee, platform fee (info tooltip with fee explanation)
- Subtotal, taxes (expandable), **Total: `h3 bold`**
- Coupon code input at bottom (collapsible)

**Stripe PaymentElement:**
Custom `appearance` config matching GearNear brand:
```js
const appearance = {
  theme: 'stripe',
  variables: {
    colorPrimary: '#0F766E',
    colorBackground: '#ffffff',
    colorText: '#27221D',
    colorDanger: '#DC2626',
    fontFamily: 'Inter, system-ui, sans-serif',
    spacingUnit: '4px',
    borderRadius: '6px',
    focusBoxShadow: '0 0 0 3px rgba(15,118,110,0.15)',
    focusOutline: 'none',
  },
  rules: {
    '.Input': {
      border: '1.5px solid #D4CFC7',
      boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.06)',
    },
    '.Input:focus': {
      border: '1.5px solid #0F766E',
    },
    '.Label': {
      fontWeight: '500',
      fontSize: '13px',
      color: '#504A43',
    },
  },
};
```

**Success Screen:**
- Confetti animation triggers immediately on mount (see Section 5)
- Center content: `CheckCircle2` icon (64px, `success` green, scale-in animation)
- "Booking confirmed!" `h1`
- Booking reference: large `mono` font, `rounded-sm bg-neutral-100 px-4 py-2`, copy-to-clipboard button
- Delivery window: calendar icon + formatted date range
- CTAs: "View Booking" (primary) + "Browse more gear" (ghost)
- Email confirmation note: `caption neutral-500`

---

### E. Supplier Dashboard

**Stats Cards Row:**
4 cards, equal width, `grid grid-cols-2 lg:grid-cols-4 gap-4`

1. **Revenue (30d)**: `$` + dollar amount, `+12%` delta green
2. **Active Bookings**: count, "2 ending this week" subtext
3. **Avg Rating**: `★ 4.8`, "from 47 reviews" subtext
4. **Pending Actions**: count badge (if >0: `accent` colored), "3 booking requests" subtext

**Bookings Table:**
- `rounded-md shadow-card bg-card overflow-hidden`
- Table header: sticky within table scroll, `bg-neutral-50 border-b`
- Columns: Renter (avatar + name), Item, Dates, Status (badge), Amount, Actions
- Row hover: `bg-neutral-50`
- Status: inline badge pill (see Badge section)
- Actions column: context-aware buttons — Pending shows "Accept / Decline", Active shows "Message", Completed shows "Review"
- Inline Accept/Decline: `success`/`error` ghost icon buttons with confirmation tooltip
- Pagination: standard `Previous 1 2 3 … Next` below table
- Export: "Export CSV" ghost button, top-right of table header

**Quick-Add Listing CTA:**
- Positioned as a floating action in the bottom-right on mobile (`rounded-full accent bg`, `+` icon, `shadow-modal`)
- On desktop: top-right of Listings section, `accent` filled button "Add listing"
- Click → modal/drawer with 3-step listing creation wizard (Photos → Details → Pricing)

**Revenue Chart (last 30 days):**
- `rounded-md shadow-card bg-card p-5`
- Recharts `AreaChart` (or similar)
- Area fill: `primary-700` at 15% opacity (`rgba(15,118,110,0.15)`)
- Line stroke: `primary-700` 2px
- X-axis: dates, `caption neutral-400`
- Y-axis: dollar values, `caption neutral-400`
- Hover tooltip: `shadow-elevated rounded bg-card px-3 py-2`, shows date + revenue
- Toggle: "Revenue" / "Bookings count" pill tab switcher above chart

---

## 11. Design Files

The canonical config files (`tailwind.config.ts` and `globals.css`) are in `C:\GearNear\docs\`.

**Font loading** (add to `app/layout.tsx` or `_document.tsx`):
```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
```

**Dependency list** (add to `package.json`):
```json
"framer-motion": "^11.0.0",
"lucide-react": "^0.376.0",
"@stripe/react-stripe-js": "^2.7.0",
"@stripe/stripe-js": "^3.4.0",
"recharts": "^2.12.0",
"react-swipeable": "^7.0.0"
```

**File structure suggestion:**
```
src/
  design-system/
    tokens.ts          ← TypeScript re-export of all design tokens (colors, spacing, etc.)
    animations.ts      ← Framer Motion variants (pageTransition, cardHover, etc.)
    components/        ← Primitive UI components (Button, Badge, Card shell, Input)
  components/
    ui/                ← shadcn/ui generated components (customized)
    layout/            ← Nav, Footer, PageWrapper, BottomNav
    features/          ← Feature-specific compound components
```

---

*GearNear Design System v1.0 — Foundation. Next: component library Storybook setup, design token sync with Figma via Token Studio.*
