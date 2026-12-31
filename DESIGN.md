# Fosslo UI Design System (`DESIGN.md`)

> Single source of truth for Fosslo (`0.69+`) UI architecture, spacing, responsive behavior, and visual tokens.
> **Chosen System:** **Apple Human Interface Guidelines (HIG)** (primary visual hierarchy, safe areas, progressive disclosure, control-vs-content separation) + **Google Material Design 3 (M3)** (Android canonical Feed / Layered-Pane scaffold & Compact / Medium / Expanded breakpoints), reinforced with a **4px spacing ramp** and **44–48px touch-target floor** (Fluent 2 / Android accessibility).

## 1. Visual Identity — Cool Silver & Jet Ink Monochrome
Never introduce saturated blues, greens, warm golds/oranges, or decorative AI-taste gradients. Hierarchy is carried strictly by contrast, spacing, typography, and hairline borders.

| Token | Value | Role |
| :--- | :--- | :--- |
| `--bg-canvas` | `#eceff2` | Primary app canvas / page background |
| `--bg-surface` | `#ffffff` | Elevated cards, sheets, settings groups |
| `--bg-subtle` | `#e4e8ed` | Secondary chips, subtle tracks, hover/press fill |
| `--bg-stage` | `#f4f6f8` | Nested content wells (card summary box, hero banner) |
| `--border` | `#d3dae2` | Standard 1px structural border |
| `--border-strong` | `#b6c0cc` | Active/focused outline, emphasized secondary buttons |
| `--border-muted` | `rgba(17,19,24,.075)` | Internal hairline dividers |
| `--text` | `#111318` | Primary ink & headings |
| `--text-secondary` | `#4a525e` | Body copy, descriptions, secondary labels |
| `--text-muted` | `#7c8594` | Metadata, timestamps, hints |
| `--accent` | `#111318` | Primary CTA fill, active tab, selected pills |

## 2. Spacing Ramp & Corner Radii (4px Base Unit)
Use tokens from the 4px ramp instead of arbitrary pixel values:
- `--sp-1: 4px` (tight icon-to-label gap, micro padding)
- `--sp-2: 8px` (chip gaps, compact vertical separation)
- `--sp-3: 12px` (card internal gaps, list item spacing)
- `--sp-4: 16px` (standard mobile horizontal page margin, card inset)
- `--sp-5: 20px` (modal padding, generous section rhythm)
- `--sp-6: 24px` (medium/expanded screen horizontal margins, dialog radii)
- `--sp-8: 32px` (major layout separations)

Corner radii:
- `--r-sm: 12px` (inputs, compact buttons, inner callouts)
- `--r-md: 18px` (grouped settings cards, tiles, summary wells)
- `--r-lg: 24px` (dialogs, bottom sheets)
- `--r-card: 26px` (primary discovery feed cards)
- `--r-pill: 999px` (pills, tags, primary CTAs, badges)

## 3. Apple HIG Layout Principles Applied
1. **Visual Hierarchy & Alignment**: Top-to-bottom, leading-to-trailing reading order; group related controls with negative space and surface containers rather than heavy horizontal rules.
2. **Progressive Disclosure**: Keep the discovery card uncluttered (author/stars -> title -> 1-sentence purpose -> media or scrollable brief -> tags -> action bar); defer deep README, issues, releases, similar repos, and AI Q&A to the layered reader sheet.
3. **Control-vs-Content Separation**: Sticky headers (`.rankHead`, `.searchTop`, `.likesHead`, `.dislikedPageHead`, `.reader nav`) and bottom navigation (`footer`) use subtle translucent frosting and hairline edge separation above scrolling content.
4. **Safe Areas & Readability**: Always honor `env(safe-area-inset-top)` and `env(safe-area-inset-bottom)` on full-screen views, sheets, and floating toasts; constrain long-form README prose to comfortable reading measure (`max-width: 68ch`).

## 4. Material Design 3 Canonical Layouts & Breakpoints
| Size Class | Width Range | Layout Adaptation |
| :--- | :--- | :--- |
| **Compact** | `< 600px` | Single-column swipe feed (`16px` margin), 2-column `#likesGrid` & `#browseTopics`, bottom-docked modal sheets (`#sheet`, `#langSheet`). |
| **Medium** | `600px – 839px` | Centered content guides (`max-width: 720px`, `24px` margin), 3-column `#likesGrid` & `#browseTopics`, 4-column `#tabs`, centered levitating modal panes. |
| **Expanded** | `>= 840px` | Centered feed (`max-width: 650px`), 4-column `#likesGrid`, 2-column canonical feed grid for `#rankList`, generous `max-width: 920px` subpage container. |
| **Compact Height** | `max-height: 520px` | Compact header/footer padding (`44px` tab height) so landscape phones maximize vertical space for content. |

## 5. Touch Targets & Interaction Consistency
- **Touch target floor**: Primary interactive controls (bottom tabs, sheet/menu rows, primary CTAs) target `44px–48px` height (`--tap-min: 44px`); compact inline pills and header capsule buttons (`#account`, `#dislikedBtn`, `#likesDislikedBtn`, `#tasteAiBtn`, `#netRecheck`) use compact `32px–38px` visual height with generous spacing.
- **Unified dismissal**: Every non-mandatory modal (`#sheet` non-reader, `#langSheet`, `#confirmSheet`, `#dislikedSheet`, `#channelPanel`, `#rankMenu`) supports Android hardware Back (`window.backInApp()`). True backdrop taps (coordinates outside the dialog rect) dismiss non-fullscreen sheets; clicks on a dialog's inner padding never dismiss it, and full-screen `#dislikedSheet` closes via its Back button or hardware Back.
- **Accessible focus**: Use `:focus-visible` (`2px solid var(--accent)`) without showing focus rings on normal touch taps.
