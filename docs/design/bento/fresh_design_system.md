---
name: "Fresh — Bento Electric System"
description: "High-contrast neo-editorial bento design system for Fresh, pairing crisp chalk surfaces, ink-black bento tiles, electric lime accents, and Space Grotesk + Inter typography."
---

## Overview

Fresh is a sharp, high-contrast mobile companion for households who want to stop throwing away food they already bought. Adopting the **Bento Electric** direction, it pairs a cool chalk canvas (`#F5F5F2`) with ink-black (`#111211`) focal tiles and **Electric Lime** (`#BEF264`) Fridge Mode accents—making savings, expiring items, and one-tap actions readable in half a second on both phones and mounted door displays.

## Colors

The palette anchors on **Ink Black** (`#111211`) for primary actions and high-contrast savings tiles, energized by **Electric Lime** (`#BEF264`) containers for Fridge Mode and live status highlights, and **Warm Amber** (`#FEF3C7` / `#78350F`) for expiring-soon alerts. Surfaces use subtle chalk tiers (`#F5F5F2` canvas, `#FFFFFF` cards, `#ECECE8` subtle tiles) separated by crisp `1px` `#E0E0DA` borders.

```yaml
colors:
  success: "#3F6212"
  warning: "#F59E0B"
  light:
    primary: "#111211"
    on-primary: "#FFFFFF"
    primary-container: "#262825"
    on-primary-container: "#BEF264"
    secondary: "#3F6212"
    on-secondary: "#FFFFFF"
    secondary-container: "#BEF264"
    on-secondary-container: "#111211"
    tertiary: "#78350F"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#FEF3C7"
    on-tertiary-container: "#78350F"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F5F5F2"
    on-background: "#111211"
    surface: "#F5F5F2"
    surface-dim: "#E0E0DA"
    surface-bright: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#ECECE8"
    surface-container: "#E4E4DE"
    surface-container-high: "#DCDCD5"
    surface-container-highest: "#D4D4CC"
    on-surface: "#111211"
    surface-variant: "#E4E4DE"
    on-surface-variant: "#5C5E5A"
    outline: "#73756F"
    outline-variant: "#E0E0DA"
    inverse-surface: "#111211"
    inverse-on-surface: "#F5F5F2"
    inverse-primary: "#BEF264"
  dark:
    primary: "#BEF264"
    on-primary: "#111211"
    primary-container: "#262825"
    on-primary-container: "#BEF264"
    secondary: "#A3E635"
    on-secondary: "#1A2E05"
    secondary-container: "#365314"
    on-secondary-container: "#ECFCCB"
    tertiary: "#FCD34D"
    on-tertiary: "#451A03"
    tertiary-container: "#78350F"
    on-tertiary-container: "#FEF3C7"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#111211"
    on-background: "#F5F5F2"
    surface: "#111211"
    surface-dim: "#0B0C0B"
    surface-bright: "#262825"
    surface-container-lowest: "#0B0C0B"
    surface-container-low: "#1A1C19"
    surface-container: "#222420"
    surface-container-high: "#2C2E2A"
    surface-container-highest: "#363834"
    on-surface: "#F5F5F2"
    surface-variant: "#2C2E2A"
    on-surface-variant: "#A8ABA4"
    outline: "#73756F"
    outline-variant: "#2C2E2A"
    inverse-surface: "#F5F5F2"
    inverse-on-surface: "#111211"
    inverse-primary: "#3F6212"
```

## Typography

Fresh pairs **Space Grotesk** for bold, architectural bento headlines with **Inter** for crisp UI copy and **JetBrains Mono** for tabular prices, expiry tags, and confidence scores. Every level above `32px` defines a `-mobile` counterpart for `390px` phone viewports.

```yaml
typography:
  display-lg:
    fontFamily: "Space Grotesk"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 46px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Space Grotesk"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Space Grotesk"
    fontSize: 34px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.5px
  headline-lg-mobile:
    fontFamily: "Space Grotesk"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Space Grotesk"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: -0.2px
  title-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.1px
  mono-md:
    fontFamily: "JetBrains Mono"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.2px
  mono-sm:
    fontFamily: "JetBrains Mono"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.3px
```

## Layout & Spacing

Mobile screens use a fluid single-column and 2-column Bento Grid layout (`390px` target viewport) with `20px` outer horizontal margins and an `8px` base spacing rhythm (`4px` half-step for tight icon-label pairs). Touch targets stay at least `48px` tall.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 20px
```

## Elevation & Depth

Bento Electric relies on **crisp structural borders** (`1px solid #E0E0DA`) and **high-contrast tonal blocks** (`#111211` ink tiles, `#BEF264` lime tiles, `#FFFFFF` cards on `#F5F5F2` chalk canvas) rather than heavy drop shadows. Only the floating bottom navigation pill dock carries a soft ambient shadow.

## Shapes

Bento cards use clean `16px` (`md`) or `20px` (`lg`) modular corners, while primary pills, status chips, and the floating bottom navigation dock use full pill radii (`9999px`).

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 16px
  lg: 20px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp and immediate. Button presses and chip toggles respond within `100ms`, and sheet or card entrances decelerate over `200ms`.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Crisp, direct, and budget-smart ("Save $46.50/mo", "Use today", "Tap to mount phone").
- **Capitalisation:** Sentence case for body and actions; crisp uppercase mono tags (`RIVERA · 3`, `TODAY`, `1D LEFT`) for bento metadata.
- **Terminology:** "Fridge", "Fridge Mode", "Use first", "I cooked this".
- **Numbers & units:** Always `tabular-nums` for dollar savings, quantities, and expiry countdowns.

## Components

Component implementations live as individual HTML sticker sheet files in `components/`.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
