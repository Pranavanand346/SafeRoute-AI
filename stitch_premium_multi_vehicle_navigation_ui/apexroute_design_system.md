---
name: "ApexRoute"
description: "High-contrast Smoked Titanium dark cockpit design system for two-wheeler and multi-vehicle navigation."
---

## Overview

ApexRoute is a precision navigation system built for handlebar-mounted phones, helmet-glanceable legibility, and seamless switching between two-wheelers, cars, and utility vehicles. The interface uses a **Smoked Titanium** dark cockpit theme—deep charcoal-slate tarmac surfaces paired with glacier-blue primary controls and coral-vermilion route markers—engineered for night riding, OLED contrast, and anti-glare readability on sharp 8px geometry.

## Colors

The palette pairs a deep petrol ink (`#002532` / `#0D3B4C`) primary with a high-visibility signal vermilion (`#B12D00` / `#FE5E2F`) secondary accent on warm limestone tarmac surfaces (`#FCF9F2` / `#F6F3EC`). Semantic status colors are reserved strictly for live traffic, elevation warnings, and active guidance states.

```yaml
colors:
  accent: "#D84315"
  success: "#0D3B4C"
  warning: "#B45309"
  light:
    primary: "#002532"
    on-primary: "#FFFFFF"
    primary-container: "#0D3B4C"
    on-primary-container: "#7DA5B9"
    secondary: "#B12D00"
    on-secondary: "#FFFFFF"
    secondary-container: "#FE5E2F"
    on-secondary-container: "#581200"
    tertiary: "#331C00"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#4D300A"
    on-tertiary-container: "#C29769"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#FCF9F2"
    on-background: "#1C1C18"
    surface: "#FCF9F2"
    surface-dim: "#DCDAD3"
    surface-bright: "#FCF9F2"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F6F3EC"
    surface-container: "#F1EEE7"
    surface-container-high: "#EBE8E1"
    surface-container-highest: "#E5E2DB"
    on-surface: "#1C1C18"
    surface-variant: "#DDE3E8"
    on-surface-variant: "#41484C"
    outline: "#71787C"
    outline-variant: "#C1C7CC"
    inverse-surface: "#31312C"
    inverse-on-surface: "#F3F0E9"
    inverse-primary: "#A4CCE1"
  dark:
    primary: "#A4CCE1"
    on-primary: "#033546"
    primary-container: "#0D3B4C"
    on-primary-container: "#7DA5B9"
    secondary: "#FFB5A0"
    on-secondary: "#601400"
    secondary-container: "#BE3100"
    on-secondary-container: "#FFDDD4"
    tertiary: "#EDBE8C"
    on-tertiary: "#462A05"
    tertiary-container: "#4D300A"
    on-tertiary-container: "#C29769"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#131410"
    on-background: "#E5E2DB"
    surface: "#131410"
    surface-dim: "#131410"
    surface-bright: "#3A3935"
    surface-container-lowest: "#0E0E0B"
    surface-container-low: "#1C1C18"
    surface-container: "#20201C"
    surface-container-high: "#2A2A26"
    surface-container-highest: "#353530"
    on-surface: "#E5E2DB"
    surface-variant: "#41484C"
    on-surface-variant: "#C1C7CC"
    outline: "#8B9296"
    outline-variant: "#41484C"
    inverse-surface: "#E5E2DB"
    inverse-on-surface: "#31312C"
    inverse-primary: "#3C6376"
```

## Typography

ApexRoute pairs **Hanken Grotesk** for crisp neo-grotesque headlines, **Outfit** for geometric body and control labels, and **JetBrains Mono** for tabular telemetry (ETA, distance, elevation grade, and speed limits). Every numeric readout uses `tabular-nums` so live updates never jitter.

```yaml
typography:
  display-lg:
    fontFamily: "Hanken Grotesk"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Hanken Grotesk"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Hanken Grotesk"
    fontSize: 34px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.5px
  headline-lg-mobile:
    fontFamily: "Hanken Grotesk"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: -0.3px
  headline-md:
    fontFamily: "Hanken Grotesk"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.2px
  title-lg:
    fontFamily: "Outfit"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Outfit"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Outfit"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Outfit"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Outfit"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Outfit"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Outfit"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.2px
  mono-lg:
    fontFamily: "JetBrains Mono"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 22px
    letterSpacing: -0.3px
  mono-md:
    fontFamily: "JetBrains Mono"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "JetBrains Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.1px
```

## Layout & Spacing

Mobile screens use a 390px fluid frame with 16px horizontal page margins and a strict 4px/8px spacing grid. Density follows **Compact Utility**: route cards, vehicle mode switchers, and telemetry strips stay tight and scannable so up to three route alternatives remain visible without excessive scrolling, while primary touch targets maintain at least 44px height for gloved or dash-mounted taps.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 16px
```

## Elevation & Depth

ApexRoute uses **Sharp Cockpit** flat tonal layering paired with crisp `1.5px` borders (`outline-variant` for inactive cards, `primary` for selected routes). Avoid heavy ambient drop shadows, blurred glassmorphism overlays, and nested card stacks. Map overlays sit on solid `surface-container-lowest` (`#FFFFFF`) panels with high-contrast borders so they remain legible over terrain and road lines.

## Shapes

Sharp, purposeful cockpit geometry with `8px` primary cards and segmented controls, `4px` inner badges and route tags, and `12px` bottom-sheet containers. Full pills (`9999px`) are reserved for compact status indicators.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 8px
  lg: 12px
  xl: 16px
  full: 9999px
```

## Motion & Micro-interaction

Interactions feel mechanical and immediate. Vehicle mode switches and route selection transitions complete in `100ms` (`ease-out`), while bottom sheets and drawer panels settle in `200ms` with a crisp deceleration curve. No decorative loops or pulsing indicators.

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

- **Tone**: Direct, rider-focused, and factual. No marketing fluff or conversational filler.
- **Capitalisation**: Sentence case for labels, route notes, and headings; title case for proper road and trail names.
- **Action Labels**: Verb-first outcomes (`Start Ride`, `Add Fuel Stop`, `Avoid Tolls`).
- **Telemetry**: Use `km`, `min`, `% grade`, and 24-hour or compact `12h` arrival times consistently with `tabular-nums`.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
