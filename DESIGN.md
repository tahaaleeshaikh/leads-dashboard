---
name: LeadScope
description: Frosted-glass working panels over a living colour field, for a one-person agency's daily lead routine.
colors:
  brand-amber: "#f59e0b"
  brand-ink: "#1c1306"
  brand-mark-light: "color-mix(in srgb, #f59e0b 62%, #3b1d00)"
  brand-soft: "color-mix(in srgb, #f59e0b 20%, transparent)"
  aura-cyan-light: "#38bdf8"
  aura-cyan-dark: "#0ea5e9"
  aura-critical: "#f87171"
  aura-warning: "#fb923c"
  aura-success: "#4ade80"
  porcelain-ground: "#eef0f6"
  ink-ground: "#07080d"
  surface-light: "rgb(255 255 255 / 0.62)"
  surface-strong-light: "rgb(255 255 255 / 0.82)"
  surface-dark: "rgb(18 19 28 / 0.5)"
  surface-strong-dark: "rgb(22 23 33 / 0.86)"
  field-light: "rgb(255 255 255 / 0.55)"
  field-dark: "rgb(0 0 0 / 0.28)"
  muted-light: "rgb(15 23 42 / 0.05)"
  muted-dark: "rgb(255 255 255 / 0.06)"
  border-light: "rgb(15 23 42 / 0.09)"
  border-dark: "rgb(255 255 255 / 0.09)"
  foreground-light: "#14151a"
  foreground-dark: "#f4f5f8"
  muted-foreground-light: "#4b4f5c"
  muted-foreground-dark: "#a8adbb"
  critical-light: "#b91c1c"
  critical-dark: "#f87171"
  warning-light: "#a14a06"
  warning-dark: "#fbbf24"
  info-light: "#1d4ed8"
  info-dark: "#60a5fa"
  success-light: "#15803d"
  success-dark: "#4ade80"
typography:
  display:
    fontFamily: "Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "2rem"
    fontWeight: 600
    lineHeight: "2.5rem"
    fontFeature: "tnum"
  headline:
    fontFamily: "Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: "2rem"
    fontFeature: "tnum"
  title:
    fontFamily: "Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: "1.5rem"
    fontFeature: "tnum"
  title-large:
    fontFamily: "Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: "1.75rem"
    fontFeature: "tnum"
  body:
    fontFamily: "Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: "1.25rem"
    fontFeature: "tnum"
  label:
    fontFamily: "Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: "1rem"
    fontFeature: "tnum"
rounded:
  sm: "4px"
  md: "6px"
  lg: "8px"
  xl: "12px"
  full: "9999px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "6": "24px"
components:
  button-primary:
    backgroundColor: "{colors.brand-amber}"
    textColor: "{colors.brand-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "36px"
  button-secondary:
    backgroundColor: "{colors.surface-light}"
    textColor: "{colors.foreground-light}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "36px"
  button-secondary-hover:
    backgroundColor: "{colors.surface-strong-light}"
  button-ghost-hover:
    backgroundColor: "{colors.muted-light}"
    textColor: "{colors.foreground-light}"
  button-danger:
    textColor: "{colors.critical-light}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "36px"
  input:
    backgroundColor: "{colors.field-light}"
    textColor: "{colors.foreground-light}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "36px"
  card:
    backgroundColor: "{colors.surface-light}"
    rounded: "{rounded.xl}"
    padding: "24px"
  popover:
    backgroundColor: "{colors.surface-strong-light}"
    rounded: "{rounded.xl}"
    padding: "4px"
  nav-item-active:
    backgroundColor: "{colors.brand-soft}"
    textColor: "{colors.foreground-light}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "36px"
  badge:
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "4px 8px"
  table-header:
    backgroundColor: "{colors.surface-strong-light}"
    textColor: "{colors.muted-foreground-light}"
    typography: "{typography.label}"
    height: "44px"
---

# Design System: LeadScope

## Overview

**Creative North Star: "The Weather Glass"**

LeadScope is a working instrument for one person at a desk: frosted panels float over a fixed, softly lit colour field, and the field reads like a barometer. At rest it holds the brand amber top-left and a cool cyan counter-hue on the right; open a lead and the lower-right field eases to that lead's health (red, orange or green). The glass is the shell, never the content: every table, number and paragraph sits on a panel opaque enough to read at a glance.

Density is Operate-mode: 14px body, compact 36px desktop controls (44px on touch), rounded-xl panels in a fixed sidebar plus sticky top bar layout. Light (cool porcelain) and dark (deep ink) are equally first-class; every token has a value for both. People who ask for reduced transparency, and browsers without backdrop-filter, get solid panels with the same layout.

The world refuses the flat grey admin panel with one accent, and refuses glass as decoration on data.

**Key Characteristics:**
- Fixed radial colour field (the aura) behind everything; content scrolls over it so the blur reads.
- Translucent panels with 22px blur, 165% saturation, a 1px light top edge and a soft offset shadow.
- One accent, amber by default and user-configurable; semantic colours only for severity and state.
- Inter throughout, tabular numerals everywhere, six sizes only.
- Signature move: the health aura on a lead's page.

## Colors

A cool neutral ground lit by two warm/cool fields, one configurable accent, and a strictly semantic severity set.

### Primary
- **Signal Amber** (brand-amber): the single accent. Primary buttons, the brand tile, avatar, unread count, checked checkboxes, selection tint, and the top-left and lower-left colour fields. Set at runtime from Settings via `--brand`; a stored legacy indigo (#4f46e5) is served as amber by the backend.
- **Amber Ink** (brand-ink): text on amber. The CSS default; when a Settings colour is applied, `--brand-foreground` is recomputed to near-black or white for contrast.
- **Deep Amber Mark** (brand-mark-light): in light mode, amber darkened toward #3b1d00 for non-text marks (progress fill, active tab underline, chart bars) and the focus ring, so they hold 3:1 on porcelain. In dark mode the mark and ring are plain brand.
- **Amber Wash** (brand-soft): 20% (light) / 22% (dark) amber; active nav item, selected table row, bulk-action bars, "emailed/opened" status pills.

### Secondary
- **Counter Cyan** (aura-cyan-light / aura-cyan-dark): the cool field top-right, the wide low mid-screen wash, and the resting state field bottom-right. Never used on UI elements.

### Tertiary
- **Health Aura hues** (aura-critical, aura-warning, aura-success): vivid field-only versions of the severity colours, used solely as `--aura-state` on a lead's page. The text-tone severity colours are too dark to glow; these never carry text.

### Neutral
- **Cool Porcelain** (porcelain-ground) / **Deep Ink** (ink-ground): the ground under the field.
- **Surface** (surface-light / surface-dark): translucent panel fill for cards, sidebar, top bar, tables, empty states.
- **Surface Strong** (surface-strong-light / surface-strong-dark): popovers, dialogs, combobox lists, sticky table header, secondary-button hover.
- **Field** (field-light / field-dark): recessed fill for inputs, selects, textareas.
- **Muted** (muted-light / muted-dark): hover fills, skeletons, gauge and bar tracks.
- **Border** (border-light / border-dark): hairline 1px borders on every panel and control.
- **Foreground / Muted Foreground**: primary text and secondary text (labels, table headers, hints).

### Semantic
- **Critical, Warning, Info, Success** (light tones darkened for 4.5:1 on porcelain; dark tones lifted for ink), each with a `-soft` tinted fill (10-14% alpha) and a 30%-alpha border for badges and alerts. Scores: 0-49 critical, 50-79 warning, 80-100 success.

### Named Rules
**The One Accent Rule.** Amber (or the user's chosen brand) is the only decorative hue on UI elements. Cyan lives only in the field; severity colours appear only where they mean something.

**The Never Colour Alone Rule.** Severity and status colour is always paired with an icon and a text label (badges) or a number plus an accessible name (gauges, score bars).

**The Mark Versus Text Rule.** Non-text amber marks use the brand-mark token, never raw brand, so they keep 3:1 on the light ground.

## Typography

**Body Font:** Inter (with system-ui, -apple-system, Segoe UI, Roboto, sans-serif)

**Character:** One neutral grotesque doing every job; hierarchy comes from size and weight (400/500/600), never from a second face. Tabular numerals are set on body so every score, count and date aligns in columns.

### Hierarchy
- **Display** (600, 32px, 40px): declared in the scale, not yet used by any shipped screen. Reserve for a single hero number if one is ever needed.
- **Headline** (600, 24px, 32px): page titles (h1), large gauge numbers.
- **Title Large** (600, 20px, 28px): auth page titles, medium gauge numbers.
- **Title** (600, 16px, 24px): card titles, dialog titles, brand name.
- **Body** (400 or 500, 14px, 20px): the default for everything: table cells, nav, buttons, inputs, descriptions.
- **Label** (500, 12px, 16px): table headers, badges, hints, validation messages, keyboard hints. Sentence case, no tracking.

### Named Rules
**The Six Sizes Rule.** Only 12, 14, 16, 20, 24 and 32px exist. No 18px, no 36px+.

**The Tabular Rule.** `font-variant-numeric: tabular-nums` is global; never switch it off for data.

## Layout

Fixed 240px glass sidebar on the left from the md breakpoint (768px), holding brand, six nav links with keyboard hints (shown from lg) and a live-status line pinned to the bottom. A sticky 56px glass top bar carries search (max 448px), notifications, theme and account menus. Below md the sidebar becomes a left drawer dialog opened from a menu button. Content is a single column capped at 1280px, padded 16px (24px from sm), with 24px gaps between blocks.

Spacing rhythm is a 4px base: 4 and 8px inside controls and lists, 12 and 16px inside panels and between related items, 24px between sections and as desktop card padding. Touch targets are 44px below sm and compact to 36/32px on desktop.

## Elevation & Depth

Depth is material, not stacked shadows: three planes. The ground plus colour field at the back; translucent glass panels in the middle (blurred, saturated, lit along the top edge); and stronger, more opaque glass for anything floating above another panel (menus, dialogs, listboxes), with a heavier drop shadow and 28px blur. Inputs go the other way: recessed with a small inset shadow and no blur of their own. Dialogs dim the page with a 50% black overlay.

### Shadow Vocabulary
- **Glass edge** (`inset 0 1px 0 var(--glass-edge)`; edge is white 85% light / 20% dark): the lit top rim on every glass panel and on secondary buttons.
- **Panel shadow light** (`0 1px 2px rgb(15 23 42 / 0.04), 0 8px 28px -6px rgb(30 34 60 / 0.14)`): resting panels on porcelain.
- **Panel shadow dark** (`0 1px 2px rgb(0 0 0 / 0.3), 0 12px 36px -8px rgb(0 0 0 / 0.55)`): resting panels on ink.
- **Float shadow** (`0 18px 48px -12px rgb(0 0 0 / 0.35)`): glass-strong popovers and dialogs.
- **Recess** (`inset 0 1px 2px rgb(0 0 0 / 0.06)`): form fields.

### Named Rules
**The Readable Glass Rule.** Text and data only ever sit on surface, surface-strong or field fills that keep 4.5:1; the colour field never shows through text at full strength.

**The Solid Fallback Rule.** Under `prefers-reduced-transparency: reduce` surfaces become solid (#ffffff / #15161e), and without backdrop-filter support they go near-opaque. New panels must use the surface tokens so they inherit this.

## Shapes

Soft, consistent rounding by role: panels, popovers and dialogs at 12px; controls, nav items and menu items at 6px; inline callouts, alerts and the brand tile at 8px; badges, progress bars, avatars and status dots fully round; checkboxes at 4px. Every panel and control has a 1px hairline border in the border token. The mobile drawer rounds only its right edge.

## Components

### Buttons
Calm and compact; colour only on the primary.
- **Shape:** gently rounded (6px), 36px tall on desktop (32px small), 44px on touch.
- **Primary:** amber fill with amber-ink text, 14px medium; hover mixes 12% black into the brand.
- **Secondary:** glass fill with hairline border and the lit top edge; hover to surface-strong.
- **Ghost:** transparent; hover to muted. Used for every icon button in the top bar.
- **Danger:** critical border and text, critical-soft fill on hover.
- **Focus / Disabled:** 2px ring outline offset 2px (deep amber in light, brand in dark); disabled at 50% opacity. Loading shows a spinner and `aria-busy`.

### Badges and Status Pills
- **Style:** fully round, 12px medium, 4px by 8px padding, semantic soft fill with 30% semantic border and semantic text.
- **Severity / audit status:** always icon plus label. Lead status pills use label text; neutral states use muted.

### Cards / Containers
- **Corner Style:** 12px.
- **Background:** glass (surface over blur).
- **Shadow Strategy:** glass edge plus panel shadow (see Elevation).
- **Border:** 1px hairline.
- **Internal Padding:** 16px, 24px from sm. Empty states use the same glass with a dashed border.

### Inputs / Fields
- **Style:** recessed field fill, hairline border, 6px radius, inset recess shadow, 12px horizontal padding, 36px (44px touch).
- **Hover:** border darkens to 22% foreground.
- **Focus:** the global 2px ring.
- **Error / Disabled:** critical border with a 12px critical message below; disabled at 60% opacity. Labels sit above the control.

### Tables
Glass wrapper (12px, scrolls up to 70% of the viewport) with a sticky header on solid surface-strong, 44px header rows of 12px muted labels, hairline row dividers, muted hover and amber-wash selected rows.

### Navigation
Sidebar links are 14px medium with a 16px icon; resting in muted foreground, hover to muted fill and foreground, active on amber wash with foreground text. Tabs use a 2px underline in brand-mark when active.

### Health Aura (signature)
On a lead's page `--aura-state` is set to `var(--aura-critical|warning|success)` from the lead's health score; a registered `@property` lets the field ease over 900ms (`cubic-bezier(0.16, 1, 0.3, 1)`). Leaving the page restores the cyan counter-hue. Field strength is 42% in light and 58% in dark.

## Do's and Don'ts

### Do:
- **Do** build every new panel from the glass surface tokens (surface, surface-strong, field) so reduced-transparency and no-blur fallbacks apply automatically.
- **Do** use glass-strong (surface-strong, 28px blur, float shadow) for anything that overlaps another panel.
- **Do** use brand-mark, not brand, for non-text amber marks and keep text on amber in brand-foreground.
- **Do** pair every severity colour with an icon and a label, or a number and an accessible name.
- **Do** keep sizes to 12/14/16/20/24/32px and numbers tabular.
- **Do** give every token a light and a dark value; both themes ship together.

### Don't:
- **Don't** put text or data directly on the colour field or on a fill thinner than the surface token.
- **Don't** hard-code the accent: read `--brand` so the Settings colour applies.
- **Don't** use the vivid aura hues for text, or the darkened severity text tones in the field.
- **Don't** add a second accent hue to UI elements; cyan belongs to the field only.
- **Don't** change the sidebar plus top bar layout or navigation model when restyling.
