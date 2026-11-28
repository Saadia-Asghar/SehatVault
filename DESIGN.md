---
name: SehatVault
description: A patient's paper medical history kept as one calm lab sheet, coloured only by their own health data and its proof.
colors:
  merino: "#f1f1ec"
  paper: "#fafaf7"
  kangaroo: "#d0c7b3"
  oyster: "#939474"
  oyster-deep: "#6b6c52"
  rifle: "#43442b"
  rifle-2: "#55563a"
  cedar: "#292728"
  line: "#dedbd0"
  line-strong: "#c9c5b6"
  data-ink: "#2f6b67"
  data: "#4a8a84"
  data-soft: "#e1ede9"
  data-mist: "#b1d6cf"
  brick: "#a23b2a"
  brick-soft: "#f3e2dc"
  moss: "#5a6e2f"
  moss-soft: "#e6ebd9"
  sand: "#ece6d8"
typography:
  display:
    fontFamily: "Sulphur Point, Avenir Next, Century Gothic, system-ui, sans-serif"
    fontSize: "clamp(2rem, 4.5vw, 3.4rem)"
    fontWeight: 300
    lineHeight: 0.98
    letterSpacing: "-0.02em"
  display-hero:
    fontFamily: "Sulphur Point, Avenir Next, Century Gothic, system-ui, sans-serif"
    fontSize: "clamp(2.4rem, 8.4vw, 4.4rem)"
    fontWeight: 300
    lineHeight: 0.98
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Sulphur Point, Avenir Next, Century Gothic, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.25
  headline-card:
    fontFamily: "Sulphur Point, Avenir Next, Century Gothic, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.25
  stat-value:
    fontFamily: "Sulphur Point, Avenir Next, Century Gothic, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 700
    lineHeight: 1
    fontFeature: "tnum"
  body:
    fontFamily: "Sulphur Point, Avenir Next, Century Gothic, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Sulphur Point, Avenir Next, Century Gothic, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 700
    lineHeight: 1.4
  urdu:
    fontFamily: "Noto Nastaliq Urdu, Geeza Pro, serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 2.1
rounded:
  input: "0.75rem"
  card: "1.125rem"
  band: "1.5rem"
  pill: "9999px"
spacing:
  chip-x: "0.75rem"
  grid-gap: "0.75rem"
  stat: "1rem"
  card: "1.25rem"
  button-x: "1.5rem"
  section: "4rem"
  section-lg: "6rem"
components:
  button-primary:
    backgroundColor: "{colors.rifle}"
    textColor: "{colors.merino}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 1.5rem"
    height: "3rem"
  button-primary-hover:
    backgroundColor: "{colors.rifle-2}"
    textColor: "{colors.merino}"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.cedar}"
    rounded: "{rounded.pill}"
    padding: "0 1.5rem"
    height: "3rem"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.cedar}"
    rounded: "{rounded.pill}"
    padding: "0 1rem"
    height: "2.75rem"
  button-danger:
    backgroundColor: "transparent"
    textColor: "{colors.brick}"
    rounded: "{rounded.pill}"
    padding: "0 1rem"
    height: "2.75rem"
  button-danger-hover:
    backgroundColor: "{colors.brick-soft}"
    textColor: "{colors.brick}"
  card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.cedar}"
    rounded: "{rounded.card}"
    padding: "{spacing.card}"
  card-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.cedar}"
    rounded: "{rounded.card}"
    padding: "{spacing.card}"
  panel-data:
    backgroundColor: "{colors.data-soft}"
    textColor: "{colors.data-ink}"
    rounded: "{rounded.card}"
    padding: "{spacing.card}"
  stat:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.cedar}"
    rounded: "{rounded.card}"
    padding: "{spacing.stat}"
  chip:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.cedar}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 0.75rem"
    height: "2rem"
  chip-data:
    backgroundColor: "{colors.data-soft}"
    textColor: "{colors.data-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 0.75rem"
    height: "2rem"
  badge:
    backgroundColor: "transparent"
    textColor: "{colors.oyster-deep}"
    rounded: "{rounded.pill}"
    padding: "0.125rem 0.625rem"
  input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.cedar}"
    typography: "{typography.body}"
    rounded: "{rounded.input}"
    padding: "0 1rem"
    height: "3rem"
  nav-item-active:
    backgroundColor: "{colors.rifle}"
    textColor: "{colors.merino}"
    rounded: "{rounded.pill}"
    padding: "0 1rem"
    height: "2.75rem"
  notice:
    backgroundColor: "{colors.sand}"
    textColor: "{colors.cedar}"
    rounded: "{rounded.input}"
    padding: "0.625rem 1rem"
---

# Design System: SehatVault

## Overview

**Creative North Star: "The Calm Lab Sheet"**

SehatVault takes a bag of loose clinic papers and hands it back as one quiet sheet you can hold. The ground is a warm off-white (Merino) with paper-white cards sitting on hairlines; ink is a soft near-black (Cedar); every action is a Rifle Green pill. The surfaces stay monochrome so that the only colour on the page is the patient's own health data and the proof behind it, set in a single sea-glass teal.

The voice is the user's hackathon kit spoken through the "Health Lab" pin layout: Sulphur Point in light uppercase for display lines, bold Sulphur Point at workhorse sizes for titles, labels and values; outlined pill chips with Simple Line Icons; stat cards that read as label, value with unit, then a small chart or source. Density is calm and phone-first: large touch targets (44 to 48px minimum), short lines, generous gaps between cards rather than boxes inside boxes.

This world refuses the mint-teal clinic template: teal-everything screens, emoji step cards or tab icons, shadowed cards, phone mockups and a centred CTA band.

**Key Characteristics:**
- Monochrome kit ground (Merino, Paper, Cedar, Oyster) with Rifle Green pill actions.
- Light uppercase Sulphur Point display voice; bold Sulphur Point for everything that must be read fast.
- Hairline cards, flat at rest, never nested.
- One sea-glass data accent reserved for health values, trends, citation and source chips, and the active-share state.
- Simple Line Icons only; no emoji anywhere.
- One authored motion: health bars settling into place, plus a slow badge rotation on the landing.

## Colors

A warm, desaturated olive-and-stone kit with one cool sea-glass voice that belongs only to data.

### Primary
- **Rifle Green** (rifle): the action colour. Primary pill buttons, the active item in the desktop sidebar, the focus ring, the text caret. Merino text on it is 8.8:1. Hover lifts to **Rifle Hover** (rifle-2).

### Tertiary (the data accent)
- **Sea-Glass Ink** (data-ink): text and icons that carry a health value or its proof: data chip text, stat-card label icons, the "Closes in" countdown of an active share. 5.4:1 on Merino, 5.9:1 on Paper, 5.1:1 on Sea-Glass Wash.
- **Sea-Glass** (data): bar and mark fill in mini charts (latest bar solid, earlier bars at 45%). 3.5:1 on Merino, so it marks shapes and is never used for text.
- **Sea-Glass Wash** (data-soft): fill for data chips and data panels (the active-share strip, cited-answer panels).
- **Sea-Glass Mist** (data-mist): borders of data chips and panels, the outline of an active share card, and text selection. Decoration only; it never carries meaning on its own.

### Neutral
- **Merino** (merino): page ground, phone header and bottom navigation, text on Rifle and Cedar.
- **Paper** (paper): card, stat, input and chip surfaces; the desktop sidebar.
- **Cedar** (cedar): all body and heading text (13.1:1 on Merino, 14.2:1 on Paper); also the inverted landing band ("At the doctor's office") with Merino text.
- **Oyster Deep** (oyster-deep): muted text, captions, chart axis labels, placeholders, secondary-button outline (4.8:1 on Merino, 5.2:1 on Paper).
- **Oyster** (oyster): input borders, fills and icons only (2.75:1 on Merino; never text).
- **Kangaroo** (kangaroo): warm stone for notice borders and secondary text on the Cedar band.
- **Sand** (sand): notice fill (demo-account banner, "check this" review fields, "Not anchored" badge).
- **Hairline** (line) and **Hairline Strong** (line-strong): card borders and dividers; chip and badge outlines, scrollbar thumb.

### Status
- **Brick** (brick) on **Brick Wash** (brick-soft): errors, revoked shares, danger buttons, "check this" flags. 5.8:1 on Merino.
- **Moss** (moss) on **Moss Wash** (moss-soft): success and the connected-wallet dot. 5.0:1 on Merino. Network and wallet status use Moss, not the data accent.

### Named Rules
**The Data-Only Colour Rule.** The sea-glass family appears only on health values, trend bars, citation and source chips, and the active-share state. It never colours navigation, wallet or network status, blockchain explainers, auth messages, feature lists or decoration. Test: cover every teal mark on the screen; if what remains is a value, a trend or a proof, it was allowed.

**The Contrast-Noted Rule.** Every colour used for text carries its measured ratio on Merino and Paper, and must clear 4.5:1. Oyster, Sea-Glass and Sea-Glass Mist are below that, so they mark shapes, borders and fills only.

## Typography

**Display Font:** Sulphur Point (with Avenir Next, Century Gothic, system-ui)
**Body Font:** Sulphur Point (same stack)
**Urdu Font:** Noto Nastaliq Urdu (with Geeza Pro, serif)

**Character:** One geometric family carries two voices: a light, tightly set uppercase for display lines that reads like a lab-sheet heading, and a bold workhorse weight for titles, labels and numbers. Sulphur Point runs small, so the root is lifted one step (106.25%) and every rem size inherits it.

### Hierarchy
- **Display** (300, uppercase, clamp(2rem, 4.5vw, 3.4rem) for sections and clamp(2.2rem, 4vw, 3rem) for app page titles, line-height 0.98, -0.02em): section headings and the page title of every app screen. Balanced wrapping.
- **Display Hero** (300, uppercase, up to 4.4rem): the landing's indented three-line headline only.
- **Title** (700, 1.5rem, 1.25): standalone panel titles.
- **Card Headline** (700, 1.25rem): record dates, share counts, card headings.
- **Stat Value** (700, 1.875rem, line-height 1, tabular figures): the number in a stat card, followed by its unit in 0.875rem regular Oyster Deep.
- **Body** (400, 1rem, 1.6): running text; lead paragraphs step to 1.125 to 1.25rem in Cedar at 85%. Keep lines near 34rem on the landing.
- **Label** (700, 0.875rem): form labels, group labels (Oyster Deep, sentence case), chip text.
- **Urdu** (Nastaliq, line-height 2.1): any `lang="ur"` or right-to-left text automatically switches face and gains room for tall ascenders.

### Named Rules
**The Two-Voice Rule.** Uppercase belongs to the light display voice only. Labels, chips, buttons and group labels stay sentence case and bold; there are no tracked-out small-caps labels above headings.

**The Tabular Numbers Rule.** Every health value, count and countdown uses tabular figures so values line up across stat cards and timelines.

## Layout

Phone first. App screens sit in a centred column (max 64rem) with 1rem side padding on phones, 1.5rem on tablets and 2.5rem on desktop. At 1024px and up a fixed 16rem Paper sidebar holds the wordmark, navigation, wallet status and Privacy / Sign out; below that, a sticky hairline header with the wordmark and a five-item labelled bottom navigation (64px tall, safe-area padded) replace it.

The landing uses a 12-column grid inside an 80rem container: hero text takes the left two-thirds with the sample record panel in the right third; section headings sit in a 4 to 5 column lead with content in the remainder. Sections breathe at 4rem vertical padding on phones and 6rem from 640px. A vertical SEHATVAULT wordmark appears on the far edge only at 1440px and wider.

Stat cards tile in two columns on phones and three from 640px, with 0.75rem gaps. Card stacks use 0.75rem vertical rhythm; cards pad 1.25rem, stats 1rem.

## Elevation & Depth

Flat. Depth comes from tone and hairlines, not shadow: Paper cards on the Merino ground, separated by a 1px Hairline border. Grouped items share one outlined container split by 1px Hairline gaps (the landing's "You stay in control" grid, timeline lists) rather than becoming separate floating cards. The landing's one inversion is a full-bleed Cedar band with Merino text.

### Named Rules
**The Hairline Rule.** Cards are flat at rest and outlined with a 1px Hairline. No heavy or ambient drop shadows on cards, stats, panels or buttons.

**The No-Nesting Rule.** A card never sits inside a card. Inner grouping uses dividers, chips or a Sea-Glass Wash panel, not a second bordered box.

## Shapes

Soft, rounded, sleeve-like geometry echoed by the logo mark (two nested rounded rectangles). Cards, stats and data panels share one generous corner (card radius); grouped grids use a slightly larger band radius. Every button, chip, badge and active navigation item is a full pill. Inputs use a gentler 0.75rem corner so fields read as fields, not buttons. Chart bars round only their top corners (4px). Focus is a 2.5px Rifle outline offset 3px with a 6px corner.

## Components

### Buttons
Confident, quiet pills.
- **Shape:** full pill, 48px minimum height (44px for ghost and danger).
- **Primary:** Rifle Green with Merino bold text, 1.5rem side padding, optional leading line icon. Hover shifts to Rifle Hover; press scales to 0.98 over 150ms. Disabled drops to 45% opacity.
- **Secondary:** transparent with a 1px Oyster Deep outline and Cedar text; hover tints Cedar at 5%.
- **Ghost:** no outline, Cedar text, Cedar 5% tint on hover; used in headers and inline "see all" links.
- **Danger:** Brick text with a half-strength Brick outline, Brick Wash on hover; used for revoke and delete.

### Chips
- **Neutral chip:** Paper fill, Hairline Strong outline, Cedar bold text, 32px tall; medicines and expired states.
- **Data chip (the proof chip):** Sea-Glass Wash fill, Sea-Glass Mist outline, Sea-Glass Ink text with a document or chemistry icon. It carries a lab value or a citation back to its source paper; in Sehat AI the citation chip is clickable and deepens to Sea-Glass Mist on hover.
- **Badge:** small outlined pill in Oyster Deep for meta states ("Verified", "Sample patient"); "Not anchored" uses the Sand notice treatment.
- **Share states:** Active is a data chip with a clock icon; Expired is a neutral chip in Oyster Deep; Revoked is Brick on Brick Wash.

### Cards / Containers
- **Corner Style:** card radius on every card, stat and panel.
- **Background:** Paper (card), transparent (quiet card), Sea-Glass Wash with Mist border (data panel).
- **Shadow Strategy:** none; see Elevation & Depth.
- **Border:** 1px Hairline; an active share card swaps it for Sea-Glass Mist.
- **Internal Padding:** 1.25rem (cards), 1rem (stats).

### Stat Card (signature)
Label row (line icon in Sea-Glass Ink plus bold Cedar label), then the value in Stat Value type with its unit, then a mini bar chart or a one-line Oyster Deep note, then an optional source chip. The mini chart draws three to five bars in Sea-Glass, the latest solid and earlier ones at 45%, year labels beneath in Oyster Deep, and the full series in a screen-reader caption.

### Inputs / Fields
- **Style:** Paper fill, 1px Oyster border, 0.75rem corners, 48px tall, Cedar text, Oyster Deep placeholder; labels sit above in bold 0.875rem.
- **Select:** native arrow removed, replaced by a thin Cedar line chevron with 2.75rem right padding.
- **Focus:** border shifts to Rifle and a 2px Rifle outline appears offset 2px.
- **Error:** Brick text messages beneath; review fields needing attention sit on a Sand panel with a Kangaroo ring and a Brick "check this" flag.

### Navigation
- **Desktop sidebar:** Paper, Hairline right edge. Items are 44px pills with a line icon and label; the active item is a Rifle pill with Merino bold text, others Cedar at 80% with a Cedar 5% hover.
- **Phone bottom bar:** Merino with a Hairline top edge, five labelled items (Home, Scan, Timeline, Sehat AI, Share) with 1.3rem line icons; the active item turns bold Cedar with a small dot before its label.
- **Wallet status:** a neutral chip with a Moss dot and the short address.

### Rotating Badge (landing signature)
A circular "SCAN · ASK · SHARE" ring of bold Cedar text around a Paper disc with a camera line icon, set into the indent of the hero headline. It turns once every 28 seconds, only when motion is allowed.

## Do's and Don'ts

### Do:
- **Do** keep working surfaces monochrome: Merino ground, Paper cards, Cedar text, Rifle Green pill actions.
- **Do** reserve the sea-glass family for health values, trend bars, citation and source chips, and the active-share state.
- **Do** separate cards with a 1px Hairline and tonal contrast, flat at rest.
- **Do** set display lines in light (300) uppercase Sulphur Point with -0.02em tracking, and everything else in sentence case.
- **Do** use Simple Line Icons for every interface icon, sized from the surrounding text (1.15em), with a text label beside any icon in navigation.
- **Do** give every text colour at least 4.5:1 on its surface and note the ratio beside new pairings.
- **Do** keep motion to the authored set: bars settling (900ms, ease-out-expo, staggered 70ms, starting at 55% height so they are never invisible), the 28s badge rotation, and 150ms colour and press transitions; all of it collapses under reduced motion.
- **Do** switch any Urdu or right-to-left text to Noto Nastaliq Urdu with 2.1 line height.

### Don't:
- **Don't** use the sea-glass accent on navigation, wallet or network status, blockchain or privacy explainers, auth success messages, feature lists or decoration.
- **Don't** put heavy or ambient shadows on cards, stats, panels or buttons.
- **Don't** nest a card inside a card.
- **Don't** use emoji anywhere, or icons from any set other than Simple Line Icons.
- **Don't** add tracked-out uppercase kickers or eyebrows above headings; the group label is bold sentence case in Oyster Deep.
- **Don't** set text in Oyster, Sea-Glass or Sea-Glass Mist; they fail text contrast.
- **Don't** add new motion beyond the authored set, or any animation that ignores reduced motion.
