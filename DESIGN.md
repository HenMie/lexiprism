---
name: "言棱 · LexiPrism"
description: "Dual-engine Chinese MBTI text-typing and Jungian cognitive analysis rendered as monochrome typographic weather on matte fiber paper."
world: "dream-surreal-impossible-worlds-alphabet-storm"
colors:
  ink: "#0a0b0a"
  ink-hover: "#242628"
  ink-body: "#1c1d1e"
  slate: "#404040"
  rain: "#595b5e"
  silver-display: "#6d727c"
  rule-strong: "#9fa3a9"
  silver: "#bcbcbf"
  control-border: "#c5c7cb"
  rule: "#d8dadd"
  rule-subtle: "#e5e6e8"
  paper-deep: "#efefed"
  paper: "#f7f7f7"
  paper-field: "#fcfcfb"
  surface-white: "#ffffff"
typography:
  display:
    fontFamily: '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif'
    fontSize: "13.3cqw"
    fontWeight: 900
    lineHeight: 0.94
    letterSpacing: "-0.04em"
  archetype-code:
    fontFamily: '"Barlow Condensed", "Noto Sans SC", sans-serif'
    fontSize: "4.5rem"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.02em"
  headline:
    fontFamily: '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif'
    fontSize: "1.875rem"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  title:
    fontFamily: '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif'
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1.35
    letterSpacing: "-0.01em"
  body:
    fontFamily: '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif'
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.75
    letterSpacing: "0em"
  label:
    fontFamily: '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif'
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "0em"
    fontFeature: '"tnum"'
rounded:
  none: "0px"
  xs: "2px"
  sm: "4px"
  md: "6px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  2xl: "56px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "8px 16px"
  button-primary-hover:
    backgroundColor: "{colors.ink-hover}"
    textColor: "{colors.paper}"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "8px 16px"
  button-secondary-hover:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  icon-button-utility:
    backgroundColor: "transparent"
    textColor: "{colors.slate}"
    rounded: "{rounded.sm}"
    width: "28px"
    height: "28px"
  chip-pill:
    backgroundColor: "transparent"
    textColor: "{colors.slate}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "4px 12px"
  chip-pill-active:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.full}"
  card-vellum:
    backgroundColor: "{colors.surface-white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "24px"
  spec-table-row:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "24px 0px"
  input-chamber:
    backgroundColor: "{colors.paper-field}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "16px"
  nav-rail:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    width: "138px"
    padding: "28px 16px"
  spectrum-axis:
    backgroundColor: "{colors.rule-subtle}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    height: "8px"
---

# Design System: 言棱 · LexiPrism

## Overview

**Creative North Star: "Typography as Weather on Matte Paper"**

言棱 · LexiPrism treats written language as an atmospheric phenomenon unfolding across unbleached matte fiber paper. Rather than packaging personality analysis inside glowing dark-mode cards or pastel temperament badges, the entire interface speaks in pure archival ink, metallic silver display accents, high-contrast rain gray telemetry, and razor-thin architectural hairlines. Monumental Chinese typography anchors the field with physical weight, eroding along its right edge through alpha mask textures into a lower disintegration plume and live drifting glyph particles before condensing into crystalline cognitive readouts.

The visual system enforces a strict split between kinetic wonder and quiet editorial craft. Atmospheric motion—the interactive Canvas2D glyph storm with a deterministic frame-0 lower disintegration plume, CSS alpha-masked headline edge erosion, water-ripple reflection pool, confined CTA right-edge boundary dissolution, high-DPI Jungian ink-material raster swatches, and streaming character condensation—lives strictly in display and transition zones. Below the fold on the landing page, content settles onto flat matte paper partitioned by `1px` architectural hairlines (domain-labeled specification rows `引擎一 · 文风` / `引擎二 · 语义` / `本地 · 主权` and a zero-radius 16-type hairline matrix); inside dedicated workspace chambers (`/qa`, `/style`, `/result`, `/history`, `/bank`), translucent vellum sheets hold generous Chinese line heights and high-contrast monochrome polarity flips free from visual interference.

This system explicitly rejects the category defaults of dark-violet AI glow panels, decorative neon gradients, floating drop-shadow cards, uppercase tracked English eyebrow kickers, decorative index numerals, and Barnum-style playful confetti. Every hairline, bar, and ink weight earns its presence by carrying structural boundaries or verifiable psycholinguistic evidence.

**Key Characteristics:**
- Strictly achromatic ink-on-paper palette driven by contrast, weight, and hairline geometry rather than hue, with WCAG AA/AAA secondary telemetry (`#595b5e`, `6.46:1` on `#f7f7f7`) and metallic silver display (`#6d727c`).
- Matte fiber paper ground (`paper-texture.png`) paired with multiply-blended monochrome raster plates, provenance-embedded high-DPI Jungian ink swatches (`swatch-ti/ne/ni/te.png`), and CSS alpha erosion masks (`erode-top.png`, `erode-bottom.png`) so organic ink artwork fuses seamlessly without rectangular edges.
- Narrow left architectural index rail (`138px` in workspaces; `9.82%` in hero frame) separating brand monogram, navigation, and truthful sample/live Engine 1 telemetry from the open canvas.
- Edge-to-edge `0px` matte-paper hairline architecture below the fold (domain-labeled spec table and 16-type matrix) paired with still, translucent vellum chambers inside interactive workspaces.
- Kinetic glyph weather bounded to hero display edges (CSS alpha mask erosion + deterministic frame-0 lower-left ink plume), confined CTA right-edge upward drift, and SSE streaming condensation; writing and analysis prose remains completely still.

## Colors

An archival, zero-chroma monochrome palette calibrated from the measured hero composition and verified for WCAG contrast—upgrading secondary telemetry (`--rain`) to `#595b5e` (`6.46:1` on `#f7f7f7`) and metallic silver display (`#6d727c`) so typography, raster swatches, and atmospheric plates share one unified, legible luminance scale.

### Primary
- **Storm Ink** (`#0a0b0a`): Primary ink mass (`--ink`), monumental display typography, unified solid primary CTA fills across hero and workspaces, active navigation text and indicator dot, `2px` brand anchor underline, active tabs/pills, continuous spectrum fills, positive LOSO sentence attribution underlines, and text selection background.
- **Charcoal Hover** (`#242628`): Hover surface for solid primary action buttons across workspaces, providing crisp tactile feedback without introducing hue.

### Neutral
- **Matte Fiber Paper** (`#f7f7f7`): Global canvas background (`--paper`) layered beneath tiled `paper-texture.png`, reversed text on solid Storm Ink controls, secondary inset containers, mobile sticky header ground, and poster export canvas.
- **Pure Vellum White** (`#ffffff`): Translucent foreground sheets (`60%`–`85%` opacity) for dedicated workspace chambers (`/qa`, `/style`, `/result`, `/history`, `/bank`), plus opaque fills for focused text inputs and poster function tiles.
- **Writing Chamber Cream** (`#fcfcfb`): Quiet warm-neutral resting surface for multi-line writing textareas (landing sandbox, `/qa`, `/style`) and sentence attribution reading panels (`/result`).
- **Deep Paper Inset** (`#efefed`): Recessed tonal block (`--paper-deep`) used for editorial headline callout strips on exported portraits.
- **Reading Charcoal** (`#1c1d1e`): Long-form body prose ink for hero value statements, deep semantic narratives, and attributed user passages where softening from pure black improves extended Chinese reading comfort.
- **Storm Slate** (`#404040`): Secondary copy (`--slate`), inactive navigation links, secondary outline button stroke and label, editorial spec row copy, and subtle icon fills.
- **Rain Gray** (`#595b5e`): Accessible tertiary telemetry and metadata (`--rain`, `6.46:1` contrast on `#f7f7f7`), timestamps, spec table domain labels (`引擎一 · 文风`, `引擎二 · 语义`, `本地 · 主权`), muted inactive axis labels, character counters, `/result` sub-heading descriptor metadata, and negative/opposing LOSO dashed underlines on the landing sandbox.
- **Metallic Silver Display** (`#6d727c`): Condensed metallic-silver display tone used on the hero reflection archetype code (`INTP ·`) paired with subtle metallic relief (`text-shadow: 0 -1px 0 rgba(255,255,255,0.9), 0 1px 1px rgba(10,11,10,0.14)`) and outer lower-burst ink specks.
- **Reinforced Rule Gray** (`#9fa3a9`): Midpoint axis ticks (`--rule-strong`), diverging attribution centerlines, sample chart mid-bars, and muted icon hover bases.
- **Metallic Silver** (`#bcbcbf`): Mid-tone atmospheric tint (`--silver`), active-card muted secondary text, and partially drafted progress segments.
- **Control Stroke Gray** (`#c5c7cb`): Outlined borders for compact utility icon buttons, form inputs, secondary workspace buttons, inactive pill chips, and custom scrollbar thumbs.
- **Architectural Hairline** (`#d8dadd`): Primary `1px` structural grid border (`--rule`) for the left index rail, hero 4-column bottom strip, below-the-fold hairline divisions (spec table, sandbox split, 16-type matrix), drawers, and resting workspace cards.
- **Subtle Hairline** (`#e5e6e8`): Internal card header/footer dividers, hairline sub-rows, and progress/spectrum track grounds (`#e2e3e6` / `#dfdfe2`).

### Named Rules
**The Zero-Chroma Ink Rule.** Do not introduce chromatic brand accents, rainbow MBTI temperament colors, or colored status badges; hierarchy and semantic polarity must be expressed exclusively through Storm Ink weight, Rain Gray (`#595b5e`) recession, Metallic Silver Display (`#6d727c`) tension, dashed-versus-solid strokes, and surface polarity flips.

**The Polarity Flip Rule.** Selected states—active filter pills, chosen MBTI atlas tiles, active answer-sheet items, and secondary CTA hovers—invert cleanly from Matte Fiber Paper with dark ink to solid Storm Ink (`#0a0b0a`) with Matte Fiber Paper (`#f7f7f7`) text.

## Typography

**Display Font:** Noto Sans SC (variable `100`–`900`, falling back to PingFang SC, Microsoft YaHei, sans-serif)
**Condensed Code Font:** Barlow Condensed (`400` and `700`, falling back to Noto Sans SC, sans-serif)
**Body Font:** Noto Sans SC (same family stack as display; tabular numerals via `font-variant-numeric: tabular-nums`)

**Character:** Heavy geometric Chinese grotesk authority paired with tight condensed Latin codes (`LP`, `INTP`), combining monumental poster presence at display scale with calm, generously leaded legibility for introspective Chinese writing.

### Hierarchy
- **Display** (`900`, `13.3cqw` top / `13.15cqw` bottom on desktop; `clamp(62px, 20vw, 92px)` mobile, line-height `0.94`, tracking `-0.04em` / `-0.025em`): Monumental hero headline (`字句 / 即人格`) with pure vertical lift (`scaleY(1.06)`, zero horizontal `scaleX` distortion) and CSS alpha erosion masks (`erode-top.png` / `erode-bottom.png`) along its rightward edge.
- **Archetype Code** (`700` loaded weight in Barlow Condensed, `4.5rem` result portrait / `4.15cqw` hero metallic-silver `INTP` with `0.09em` tracking / `2.25rem` atlas / `1.5rem` rail `LP`, line-height `0.96`–`1`): Four-letter MBTI identifiers and brand monogram paired directly beside Chinese headings.
- **Headline** (`800`, `1.875rem` desktop / `1.5rem` mobile, line-height `1.2`, tracking `-0.025em`): Workspace page titles (`AppShell`), landing lower-section headings (opening directly with Chinese titles, zero English eyebrow kickers), and paired Chinese archetype names (`逻辑学家`, with secondary descriptor metadata positioned cleanly below the heading on `/result`).
- **Title** (`700`–`800`, `1rem`–`1.125rem` editorial spec rows and card headers / `0.875rem` dense report panels / `1.12cqw`–`1.14cqw` hero strip, line-height `1.25`–`1.35`, tracking `-0.01em`): Card headers, bottom architectural strip column headings, spec-table titles, and open-ended philosophical question prompts (question stems scale up to `1.25rem`–`1.5rem` at `800` weight).
- **Body** (`400`–`500`, `0.875rem` general prose / `0.9375rem` writing chamber textareas, line-height `1.75`–`2.0`, tracking `0em`): Deep semantic narratives, writing inputs, and LOSO sentence-attribution passages sized so `1.5px`–`2px` underline annotations sit cleanly without crowding descenders or punctuation.
- **Label** (`500`–`700`, `0.75rem` controls, navigation, domain labels, and metadata / `0.6875rem` compact stack roles, line-height `1.25`, `font-variant-numeric: tabular-nums`): Left-rail links, spec-table domain labels (`引擎一 · 文风`, `引擎二 · 语义`, `本地 · 主权`), button text, engine pills, 4-axis percentages, character counts, and latency readouts.

### Named Rules
**The Tabular Telemetry Rule.** Every live numerical readout—Engine 1 latency (`118ms`), feature dimensions (`24维`), Top-1 confidence (`41.8%`), dual-engine consensus (`86%`), 4-axis percentages, character counters, and diverging LOSO deltas—must declare `tabular-nums` so streaming updates and hover states never jitter horizontally.

**The Calm-Prose Reading Rule.** Reserve vertical scaling (`scaleY(1.06)`), tight tracking (`-0.04em`), alpha erosion masks, and condensed Latin styling strictly for monumental headlines and four-letter codes; Chinese prose passages and writing textareas must keep neutral tracking (`0em`) and `1.75`+ line height.

## Layout

The spatial system alternates between a precision-proportioned full-bleed hero frame, flat hairline architectural divisions below the fold, and a sticky rail-plus-workspace grid for deep writing and analysis.

- **Hero Proportional Frame (`>= 900px`):** A full-width `1344 / 756` (`16:9`) container (`container-type: inline-size`) where all 26 regions scale proportionally in `cqw` units. A narrow left architectural index rail occupies `9.82%` width (`132px` at `1344px`), bounded by a `1px solid #d8dadd` vertical rule; a full-width 4-column architectural strip anchors the lower `20.63%` (`y = 79.37%`), divided by `1px` top and vertical hairlines at `25%`, `50%`, and `75%`.
- **Hero Mobile Architectural Grid (`< 900px`):** The same single DOM switches to a 2-column CSS Grid (`grid-template-columns: 1fr auto`, `20px` side padding, `12px 10px` gap). Row 1 pairs the `言棱 LP` wordmark on the left with compact `32px` utility icon buttons docked on the right; Row 2 spans a horizontal wrapped hairline nav strip (`border-top` + `border-bottom`); Row 3 layers the monumental display headline directly against the rightward-bleeding storm plate (`width: 68%`, `margin-right: -20px`); subsequent rows stack subtitle, full-width CTAs (`46px` / `44px`), reflection link + water ripple, and the 4 hairline-topped bottom strip columns.
- **Below-the-Fold Landing Architecture:** Centered inside `max-w-[1344px]` (`px-5 sm:px-10 lg:px-14`, `py-12`–`py-14`) directly on matte fiber paper with zero outer card boxes:
  - Live Engine 1 Sandbox uses a `12-column` hairline split (`7 / 5`, `divide-y lg:divide-x divide-[#d8dadd]`, `border-b border-[#d8dadd]`).
  - Dual-Engine Comparison uses an asymmetric 3-row editorial specification table (`border-y divide-y divide-[#d8dadd]`, `2 / 3 / 5 / 2` columns on `md+`) anchored by semantic domain labels (`引擎一 · 文风`, `引擎二 · 语义`, `本地 · 主权`).
  - 16-Type Temperament Atlas uses a flat `1px` hairline matrix (`7 / 5` outer split, `sm:grid-cols-2` inner hairline quadrants, and a hairline-divided 4-column Jungian function stack).
- **Workspace Shell (`AppShell`):** On desktop (`>= 1024px`), a sticky `138px` left rail (`h-screen`, `border-r border-[#d8dadd]`, `px-4 py-7`) anchors navigation and live local-archive/engine status while the right workspace centers content inside `max-w-[1160px]` (`px-5 sm:px-8 lg:px-10`, `8 / 4` grids on `/qa` and `/style`, `5 / 7` splits on `/result`). Below `1024px`, the rail folds into a sticky translucent top bar (`bg-[#f7f7f7]/95 backdrop-blur`) with a chip-wrapped dropdown nav.
- **Spacing Rhythm:** Built on a crisp `4px` base step (`4px`, `8px`, `16px`, `24px`, `32px`, `56px`)—tight `4px`–`8px` micro groupings inside telemetry blocks and chip bars, `16px`–`24px` inside hairline cells and workspace cards, and `48px`–`56px` vertical cadence between landing bands.

## Elevation & Depth

Surfaces sit flat by default on tiled Matte Fiber Paper (`paper-texture.png`, `420px × 480px`). Depth is communicated through architectural `1px` hairlines (`#d8dadd`), subtle translucent vellum planes (`rgba(255, 255, 255, 0.60)` to `0.85`) inside dedicated workspace chambers, and solid Storm Ink polarity shifts—never ambient card drop shadows.

Organic monochrome raster plates (`storm-particles-plate.png`, `water-ripple-plate.png`, `col2-wave-plate.png`) sit directly over the fiber paper using `mix-blend-mode: multiply` calibrated with `filter: brightness(1.045) contrast(1.09)`, eliminating matte white edge seams so ink dispersion reads as printed directly onto the page. Only floating slide-over drawers (`ApiSettingsDrawer`, `FollowUpChatDrawer`) and confirmation modals lift off the paper plane with a blurred ink scrim and deep shadow.

### Shadow Vocabulary
- **Overlay Sheet** (`box-shadow: 0 25px 50px -12px rgb(0 0 0 / 0.25)`): Reserved exclusively for floating slide-over drawers and confirmation modal dialogs paired with a `1px` perimeter hairline (`#d8dadd` on drawers, `#0a0b0a` on modals).
- **Modal Scrim** (`background: rgba(10, 11, 10, 0.25)` to `0.30`; `backdrop-filter: blur(2px)`): Dims and softly separates the paper workspace behind open drawers and modals.
- **Metallic Edge Relief** (`text-shadow: 0 -1px 0 rgba(255, 255, 255, 0.9), 0 1px 1px rgba(10, 11, 10, 0.14)`): Crisp top highlight and hairline underside relief reserved exclusively for the hero Metallic Silver Display code (`INTP`, `#6d727c`).
- **Focus Ring** (`outline: 1.5px solid #0a0b0a; outline-offset: 2px`): Global `:focus-visible` indicator across interactive links, buttons, and controls.

### Named Rules
**The Hairline-Over-Shadow Rule.** Static cards, below-the-fold architectural matrices, navigation rails, telemetry panels, and split strips remain completely shadowless; use `1px solid #d8dadd` boundaries (escalating to `1px solid #0a0b0a` when selected or hovered) to define planes.

**The Multiply Plate Integration Rule.** Every atmospheric monochrome raster plate laid over paper must apply `mix-blend-mode: multiply` with luminance calibration (`brightness(1.045) contrast(1.09)`) so its white background dissolves invisibly into the tiled fiber paper.

## Shapes

The form language pairs zero-radius architectural divisions across the landing canvas with restrained, tactile micro-radii on interactive controls and workspace chambers.

- **Architectural Partitions & Landing Matrix (`0px`):** Full-bleed bands, the left index rail, the 4-column hero bottom strip, the below-the-fold sandbox textarea, domain-labeled editorial spec rows, 16-type hairline matrix tiles, Jungian stack cells, and exported editorial poster frames stay razor-sharp (`0px`) to preserve print-plate discipline.
- **Workspace Vellum Cards & Hero CTAs (`6px`):** Dedicated workspace containers (`/qa`, `/style`, `/result`, `/history`, `/bank`), workspace writing textareas, drawers' nested status cards, and hero CTA buttons (`0.46cqw`, ~`6px` desktop and mobile) soften corners gently without becoming bubbly.
- **Workspace Controls & Swatches (`4px`):** Standard workspace buttons, compact `28px × 28px` utility icon squares (`0.3cqw` desktop / `5px` mobile), high-DPI Jungian ink swatch tiles (`0.32cqw`), single-line text inputs, Top-3 gradient switcher tiles, and answer-sheet index rows use crisp `4px` corners.
- **Inline Attribution Spans (`2px`):** Sentence-level LOSO highlight spans use minimal `2px` rounding so highlights hug prose cleanly.
- **Pills, Tracks & Status Dots (`9999px`):** Engine tags (`文风引擎`, `推理引擎`), category filter chips, sandbox preset pills, danmaku strips, 4-axis continuous tracks and markers, toggle switches, and the `5px` active navigation dot use full circular rounding.
- **Line Weight Grammar:** `1px` hairlines (`#d8dadd` / `#c5c7cb`) frame layout structure and resting controls; `1.25px` strokes outline hero secondary buttons; `2px` Storm Ink rules anchor the `言棱 LP` brand mark and reinforce positive LOSO sentence attribution underlines (contrasted against `1.5px`–`2px` dashed Rain Gray underlines for opposing pull).

## Components

Every component feels like calibrated archival stationery—crisp hairline edges, zero ornamental chrome, and decisive monochrome state shifts.

### Buttons
- **Shape:** Restrained rectangular radius (`4px` across workspaces; `0.46cqw` / ~`6px` on hero CTAs).
- **Primary:** Solid Storm Ink (`#0a0b0a`) with Matte Fiber Paper (`#f7f7f7`) `600`-weight text, `8px 16px` padding (hero primary CTA stretches to `46px` mobile height). Workspace hover shifts cleanly to Charcoal Hover (`#242628`); disabled reduces to `40%` opacity. On the hero stage, hovering or focusing the primary CTA activates `.cta-edge-dissolve-mask` (a `14%`-wide right-edge paper-fade micro-speck overlay over `320ms cubic-bezier(0.22, 1, 0.36, 1)`) and lifts 4 confined edge specks (`言 棱 · 思`, `10px`, upward `dy: -8px` to `-14px`, minimal `dx: 2px` to `5px`, `380ms cubic-bezier(0.22, 1, 0.36, 1)`) so hover motion never collides with the neighboring secondary button.
- **Secondary / Outline:** Transparent or `80%` white fill with `1px solid #c5c7cb` (or `1.25px solid #404040` on hero; `1px solid #0a0b0a` for strong secondary links) and Storm Ink/Slate text. Hover either sharpens the border to `#0a0b0a` or flips polarity to solid `#0a0b0a` fill with `#f7f7f7` text.
- **Utility Icon Button:** Square `28px × 28px` (`1.88cqw × 1.82cqw` on hero; `32px × 32px` on mobile hero) transparent button with `1px solid #c5c7cb`, `4px` radius, and `1.8`-stroke monochrome icon; hover transitions border and stroke to `#0a0b0a`.

### Chips
- **Style:** Full-pill (`9999px`) with `1px solid #c5c7cb` or `#d0d2d6` hairline, transparent or `70%` white fill, `4px 12px` padding, and `11px`–`12px` `500`–`600` Storm Slate text.
- **State:** Hover darkens border and text to `#0a0b0a`; selected filter chips invert to solid `#0a0b0a` fill with `#f7f7f7` text. Read-only status tags (`常驻启用`, `5 题精选`, `示例预览`) use `1px solid #0a0b0a` outlines on paper.

### Cards / Containers
- **Landing Hairline Planes (`0px`):** Below-the-fold sections (Live Sandbox, domain-labeled editorial spec table `引擎一 · 文风` / `引擎二 · 语义` / `本地 · 主权`, and 16-Type Atlas matrix) sit flat on `#f7f7f7` matte paper with `0px` corners and `1px solid #d8dadd` orthogonal grid dividers—zero rounded card shells or white box fills.
- **Workspace Vellum Cards (`6px`):** Dedicated workspace views (`/qa`, `/style`, `/result`, `/history`, `/bank`) use translucent Pure Vellum White (`rgba(255, 255, 255, 0.60)`–`0.85`), `6px` corners (`4px` for nested metric boxes and selectable tiles), `1px solid #d8dadd` borders (escalating to `#0a0b0a` when emphasized or selected), `16px`–`24px` padding, and zero resting shadow.

### Inputs / Fields
- **Style:** `1px solid #c5c7cb` border, Writing Chamber Cream (`#fcfcfb`) for multi-line textareas (`0px` radius inside the landing hairline sandbox; `6px` radius in `/qa` and `/style`; `16px` padding, `14px`–`15px` text, `1.75`–`2.0` line height) and solid `#ffffff` for compact single-line search/API inputs (`4px` radius, `8px 12px` padding, `12px` text).
- **Focus:** Border shifts crisply to `#0a0b0a` and workspace textarea fill lifts subtly to `#ffffff` without glowing halo rings; keyboard focus falls back globally to `1.5px solid #0a0b0a` outline (`2px` offset).
- **Error / Disabled:** Validation or stream errors appear in crisp `1px solid #0a0b0a` white callout frames with high-contrast icon and direct recovery actions rather than red alert chrome.

### Navigation
- **Desktop Left Rail:** Sticky `138px` vertical index rail (`9.82%` on hero) bounded right by `1px solid #d8dadd`. Top carries the `言棱 LP` wordmark (`Noto Sans SC` `800` + `Barlow Condensed` `700`) locked above a `2px solid #0a0b0a` horizontal anchor rule; middle stacks vertical route links (`13.5px`) where the active route gains `700` weight and a right-aligned `5px` solid `#0a0b0a` dot; bottom sits below a `1px` divider displaying Engine 1 telemetry (`引擎1 示例 118ms`, `句级归因 / 特征维 24维 / 示例度 84%` on hero; live `<120ms`, channel, and archive counts in `AppShell`) in tabular numerals plus square utility icon buttons.
- **Mobile Treatment:** Below `1024px` in workspaces, collapses into a sticky `bg-[#f7f7f7]/95 backdrop-blur` top bar with the brand monogram, compact engine-channel button, and a `32px` menu button toggling wrapped pill-bordered nav links (`#0a0b0a` solid fill when active).

### Dual-Engine Spectrum & LOSO Attribution
- **4-Axis Continuous Spectrum:** `8px` (`h-2`, `6px` in sandbox) full-pill `#e4e5e8` / `#e2e3e6` track bisected by a `1px` `#9fa3a9` midpoint tick, filled from center in `#0a0b0a` toward the dominant pole, overlaid on `/result` with a hollow `12px` (`border-2 border-[#0a0b0a] bg-white`) marker for Engine 1 stylometry and a solid `10px` (`bg-[#0a0b0a] ring-2 ring-white`) marker for Engine 2 semantic inference.
- **Sentence-Level LOSO Highlighting:** Exact-offset interactive sentence spans rendered inline within prose (`0px`–`2px` radius). Positive reinforcement (`+Δ`) applies translucent Storm Ink tint (up to `16%` alpha) + `1.5px`–`2px solid #0a0b0a` bottom rule; opposing pull (`-Δ`) applies translucent Rain Gray tint + `1.5px`–`2px dashed #595b5e` bottom rule; neutral sentences carry subtle dotted or transparent baselines. Selecting a sentence on `/result` locks a `1px` `#0a0b0a` ring and drives a diverging horizontal bar chart (`#0a0b0a` rightward positive bars vs muted gray leftward negative bars around a `50%` centerline).

### Alphabet Storm, Raster Swatches & Condensation Canvas
- **Hero Typographic Storm (`AlphabetStormCanvas`) & Alpha Erosion Masks:** Monumental `字句 / 即人格` display spans carry static CSS alpha erosion masks (`/assets/swatches/erode-top.png`, `/assets/swatches/erode-bottom.png`, `mask-size: 100% 100%`) that bite organically into their right edges even with scripts disabled. Layered above (`z-index: 17`, `pointer-events: none`), `AlphabetStormCanvas` anchors a deterministic frame-0 lower disintegration plume (`mulberry32(20261221)`, `240` specks in `#0a0b0a` / `#404040` / `#6d727c` erupting off `格`, rendered even when paused or under `prefers-reduced-motion: reduce`) and animates `64` live monochrome glyph particles across 3 depth layers (`opacity 0.24`–`0.58`), clipped strictly right of the index rail (`x > 10%`) and above the bottom strip (`y < 78.5%`). Pointer movement imparts directional wind wake and swirl; clicking blank paper spawns a 14-glyph burst; motion entering the reflection zone (`y: 59%–78%`) radiates elliptical `#8a8f98` water ripples beneath the direct `/result?demo=1` reflection link (`INTP · 逻辑学家 (示例 41.8%)`).
- **High-DPI Ink-Material Swatches:** Four static provenance-embedded raster swatches (`/assets/swatches/swatch-ti.png`, `swatch-ne.png`, `swatch-ni.png`, `swatch-te.png`, `1.95cqw × 1.95cqw`, `0.32cqw` radius, `1px solid #d0d2d6`, `object-cover`) accompany the hero Col 3 Jungian bars so each cognitive signal carries a distinct monochrome ink texture without runtime canvas overhead.
- **Streaming Condensation (`StormCondensationOverlay`):** During live SSE analysis on `/result`, up to 40 real characters from the user's own text spiral elliptically inward (`h-24` canvas) shifting toward `#0a0b0a` until Engine 2 finishes streaming. Both animated canvas loops automatically suspend on hidden tabs, off-screen intersection, manual rail pause, and `prefers-reduced-motion: reduce`.

### Overlay Drawers & Modals
- **Slide-Over Drawers (`ApiSettingsDrawer`, `FollowUpChatDrawer`):** Right-anchored full-height panels (`max-width: 440px`–`480px`) dressed in `#f7f7f7` plus tiled `paper-texture.png`, bounded left by `1px solid #d8dadd` and lifted with `shadow-2xl` over a `rgba(10, 11, 10, 0.25)` `2px`-blurred scrim. Header and footer lock inside `1px` hairline dividers around an independently scrolling body, leading directly with crisp Chinese titles.

## Do's and Don'ts

### Do:
- **Do** preserve the monochrome ink-on-paper polarity (`#f7f7f7` ground, `#0a0b0a` primary ink, `#595b5e` accessible Rain Gray telemetry, `#6d727c` Metallic Silver Display, `#d8dadd` `1px` hairlines) across every new route, modal, and data visualization per The Zero-Chroma Ink Rule.
- **Do** apply `mix-blend-mode: multiply` with `brightness(1.045) contrast(1.09)` whenever placing monochrome ink or ripple raster plates over the tiled `paper-texture.png` surface, and use static provenance-embedded swatches/alpha masks rather than redundant runtime canvas fills.
- **Do** apply `tabular-nums` to all percentages, latencies, character counters, and diverging LOSO deltas so live Engine 1 and SSE Engine 2 updates stay rock-steady.
- **Do** confine button hover dissolution to the CTA's own right boundary (`cta-edge-dissolve-mask` + minimal upward speck drift) so interactive effects never cross into neighboring buttons or copy.
- **Do** keep writing textareas, attribution reading passages, and long-form semantic narratives completely stationary, honoring `prefers-reduced-motion: reduce` across all animated canvas loops and CSS transitions while preserving static alpha-mask erosion and frame-0 plume geometry.

### Don't:
- **Don't** introduce colored MBTI temperament palettes, violet/neon AI glows, gradient buttons, or decorative pastel badges; monochrome restraint is the brand's defining signature.
- **Don't** add box shadows to resting cards, below-the-fold editorial rows, navigation rails, metric blocks, or hairline strips; reserve `shadow-2xl` strictly for floating drawers and modal dialogs.
- **Don't** allow kinetic storm particles, hover glyph dissolution, or ripple animations to overlap body paragraphs, writing inputs, adjacent buttons, or sentence-attribution reading panes.
- **Don't** place opaque white-backed raster artwork directly onto `#f7f7f7` fiber paper without multiply blending, which breaks the illusion of ink absorbed into paper.
- **Don't** add uppercase tracked English eyebrow kickers or decorative `01 / 02 / 03` numerals above section headings, result portraits, or drawer titles; lead directly with clear Chinese headings and domain labels.
