# OmniCiv — UI / UX Design

**Version:** 0.1 (Foundation)
**Last updated:** 2026-08-23
**Scope:** Design principles, tokens, responsive strategy, navigation, component library, and key-screen wireframes for both **mobile** and **desktop**.

> **Design mandate:** the interface must feel equally native on a phone at a site visit and on a workstation in the office. Mobile-first, touch-friendly, accessible, and trustworthy — an "engineering-grade" instrument, not a flashy consumer app.

---

## 1. Design principles

1. **Trust is the aesthetic.** Calm, precise, high-contrast, uncluttered. Every design choice should say "this number is correct and defensible."
2. **Show the provenance *and* the work.** Numbers are first-class objects you can trace. The UI must make "where did this come from?" *and* "how was it calculated?" one-tap actions — every value expands into a step-by-step Worked Calculation the user can verify by hand.
3. **Mobile-first, then enhance.** Design the smallest screen first; progressively add density and side-by-side panels on larger screens.
4. **Data-dense without clutter.** Engineers need a lot on screen — use hierarchy, whitespace, and disclosure instead of hiding information behind clicks.
5. **One system, two modes.** Practice and Learn share components and tokens; only content and a few affordances differ.
6. **Accessible by default.** WCAG 2.2 AA minimum, full keyboard support, respects reduced motion and color-scheme preferences.
7. **Fast and forgiving.** Skeletons over spinners, optimistic UI where safe, clear validation, easy undo, offline tolerance.

## 2. Brand & voice

- **Personality:** competent, exact, understated, quietly confident. Think "lab instrument" + "field notebook."
- **Voice in UI copy:** plain, direct, non-absolute. Never grandiose. Mirrors the report guardrails: no "groundbreaking," no "first complete dataset." Errors are specific and actionable.
- **Imagery:** technical diagrams, plots, and iconography over stock photography. Real charts beat decorative art.

## 3. Design tokens

Tokens are the single source of truth, defined as CSS variables and mirrored in `tailwind.config.ts`. Full reference lives in `apps/web/src/styles/globals.css`.

### 3.1 Color — light theme

| Token | Value | Use |
|-------|-------|-----|
| `--bg` | `#F7F8FA` | App background |
| `--surface` | `#FFFFFF` | Cards, panels |
| `--surface-2` | `#EEF1F5` | Subtle fills, table stripes |
| `--border` | `#DDE2E9` | Dividers, card borders |
| `--text` | `#0F172A` | Primary text |
| `--text-muted` | `#5B6472` | Secondary text |
| `--primary` | `#1F6FEB` | Primary actions, links (engineering blue) |
| `--primary-fg` | `#FFFFFF` | Text on primary |
| `--accent` | `#0E9F6E` | "Verified / computed" success accent |
| `--warning` | `#B7791F` | Assumptions, limitations |
| `--danger` | `#D64545` | Validation errors, physical anomalies |
| `--info` | `#3B7DD8` | Citations, informational |

### 3.2 Color — dark theme

| Token | Value |
|-------|-------|
| `--bg` | `#0B0F17` |
| `--surface` | `#131A26` |
| `--surface-2` | `#1B2433` |
| `--border` | `#26303F` |
| `--text` | `#E6EAF0` |
| `--text-muted` | `#93A0B2` |
| `--primary` | `#5B9BFF` |
| `--accent` | `#2BD4A0` |
| `--warning` | `#E0B341` |
| `--danger` | `#F0736B` |

> Theme is chosen by the viewer; the app respects `prefers-color-scheme` and offers an explicit toggle. Define light on `:root`, override under `@media (prefers-color-scheme: dark)` guarded so a manual `[data-theme]` toggle always wins.

### 3.3 Typography

- **UI / body:** `Inter` (fallback: system-ui, sans-serif). Highly legible at small sizes.
- **Numeric / data / code:** `JetBrains Mono` (fallback: ui-monospace, monospace). **Tabular figures on** for all numbers so columns align.
- **Scale (rem):** `xs .75 · sm .875 · base 1 · lg 1.125 · xl 1.25 · 2xl 1.5 · 3xl 1.875 · 4xl 2.25`.
- **Line-height:** 1.5 body, 1.2 headings. Long-form (lessons, reports) max width ~72ch.

### 3.4 Spacing, radius, elevation, motion

- **Spacing scale (px):** 2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64 (4-px base grid).
- **Radius:** `sm 6 · md 10 · lg 14 · full 9999`. Cards `md`, inputs `md`, pills `full`.
- **Elevation:** three levels only — flat (border), raised (subtle shadow), overlay (modals/sheets). Avoid heavy shadows.
- **Motion:** 150 ms ease-out for most transitions, 250 ms for sheets/modals. **All motion disabled under `prefers-reduced-motion`.**

## 4. Responsive strategy

### 4.1 Breakpoints

| Name | Min width | Primary layout |
|------|-----------|----------------|
| `base` (mobile) | 0 | Single column, bottom tab nav, sheets |
| `sm` | 640px | Larger phones / small tablets — roomier single column |
| `md` | 768px | Tablet — 2-column where useful, collapsible sidebar |
| `lg` | 1024px | Desktop — persistent sidebar + content + optional right panel |
| `xl` | 1280px | Wide — three-pane (nav · content · provenance/inspector) |
| `2xl` | 1536px | Max content width capped; center with gutters |

### 4.2 Adaptive navigation (the key mobile/desktop difference)

- **Mobile (`base`–`sm`):** a **bottom tab bar** (5 items max: Home, Projects, New, Learn, More). A top app bar shows title + context actions. Secondary nav opens in **bottom sheets**. Big touch targets (≥ 44×44 px).
- **Tablet (`md`):** collapsible left **icon rail** that expands on tap; content gets more density.
- **Desktop (`lg`+):** persistent left **sidebar** (labeled sections), main content, and a contextual **right inspector panel** (provenance, help, comments) that can be toggled. On `xl`, all three panes visible at once.

### 4.3 Content adaptation patterns

- **Tables → cards.** Data tables render as full tables on `md`+ and as stacked, labeled cards on mobile (never horizontal-scroll a whole page). Genuinely wide artifacts (matrices, long plots) live in their own `overflow-x:auto` container.
- **Wizards.** Multi-step flows are a full-screen stepper on mobile (one step per screen) and a side-rail stepper with the form beside it on desktop.
- **Plots.** Responsive SVG, `max-width:100%`; pinch-zoom enabled on mobile; hover tooltips become tap tooltips.
- **Provenance / inspector.** A slide-up **bottom sheet** on mobile; a docked **right panel** on desktop.
- **Modals.** Bottom sheets on mobile, centered dialogs on desktop.

## 5. Information architecture

```
Home (Dashboard)
├── Projects → Project → Analyses → Analysis (Results + Provenance)
├── New Analysis (wizard)  ← the primary "do work" entry
├── Reports (Studio: draft / review / sealed)
├── Knowledge (search standards & formulas, browse by standard × domain)
├── Learn (paths → lessons → interactive sandbox)
└── More: Data uploads · Team · Settings · Account · Help
```

## 6. Layout shells

### 6.1 Desktop shell (`lg`+)

```
┌───────────────────────────────────────────────────────────────────┐
│ Topbar:  OmniCiv   [ Project: Kumasi Soil Lab ▾ ]     ⌘K  ◐  ⚙  ◔  │
├──────────┬──────────────────────────────────────────┬─────────────┤
│ SIDEBAR  │  MAIN CONTENT                             │ INSPECTOR   │
│          │                                           │ (toggle)    │
│ ⌂ Home   │  <page: dashboard / results / lesson>     │ Provenance  │
│ ▤ Project│                                           │ • input →   │
│ + New    │                                           │   formula → │
│ ▦ Reports│                                           │   clause    │
│ ◈ Know.  │                                           │ Citations   │
│ ◎ Learn  │                                           │ Comments    │
│ … More   │                                           │ Help        │
└──────────┴──────────────────────────────────────────┴─────────────┘
```

### 6.2 Mobile shell (`base`)

```
┌─────────────────────────────┐
│ ‹  Analysis · Triaxial   ⋮   │  top app bar
├─────────────────────────────┤
│                             │
│   MAIN CONTENT (1 column)   │
│   cards, results, steps     │
│                             │
│   [ Trace this number ]  ↑  │  → opens bottom sheet
│                             │
├─────────────────────────────┤
│  ⌂     ▤      ⊕     ◎    ⋯   │  bottom tab bar
│ Home Projects New Learn More│
└─────────────────────────────┘
```

## 7. Component library

Built on **shadcn/ui + Tailwind**, extended with OmniCiv-specific components. All components are theme-aware and keyboard-accessible.

### 7.1 Primitives (design-system)
Button (primary/secondary/ghost/danger), Input, Select, Combobox, Checkbox, Radio, Switch, Textarea, Tabs, Tooltip, Toast, Dialog, **Sheet** (bottom/side), Card, Badge/Chip, Table, Skeleton, Progress, Stepper, Breadcrumb, Avatar, EmptyState, Alert/Callout.

### 7.2 OmniCiv-specific components

| Component | Purpose | Responsive behavior |
|-----------|---------|---------------------|
| **ResultCard** | Shows a computed metric with value, unit, and a "trace" affordance | Card grid on desktop, stacked on mobile |
| **ProvenancePanel** | The input → formula → script → clause chain for a value | Right dock (desktop) / bottom sheet (mobile) |
| **WorkedCalculation** | Step-by-step derivation (formula → substituted values → intermediate steps → result) a user can follow by hand | Expandable ledger; scrolls; each step's math wraps/scrolls, never overflows page |
| **CitationChip** | Inline "[BS 1377-8, cl. 4.2]" that opens the source excerpt | Inline; tap opens popover/sheet |
| **FormulaBlock** | Renders the exact formula (KaTeX) with variable legend | Scrolls horizontally if wide |
| **PlotViewer** | Interactive/static engineering plot (Mohr circle, envelope) | Responsive SVG, pinch-zoom on mobile |
| **UnitField** | Numeric input with a unit selector (pint-backed) | Full-width on mobile |
| **DataUploadZone** | Drag-drop CSV/XLSX + template download + validation preview | Tap-to-pick on mobile |
| **ValidationList** | Per-row/field validation results from Pydantic | Collapsible groups |
| **AnalysisWizard** | Domain → test → inputs → review → run stepper | Full-screen steps (mobile) / side-rail (desktop) |
| **StandardBrowser** | Browse KB by standard family × domain | Two-pane (desktop) / drill-down (mobile) |
| **LessonPlayer** | Concept + live sandbox calc + checkpoints | Stacked (mobile) / split (desktop) |
| **ReviewBar** | Draft → Review → Approved/Sealed status + actions | Sticky bottom (mobile) / top (desktop) |
| **OfflineBadge** | Indicates offline / local-compute / pending-sync state | Global, in top bar |

### 7.3 Status & semantics

- **Verified/computed** → accent (green) with a ✓; **assumption/limitation** → warning (amber); **error/anomaly** → danger (red); **citation/info** → info (blue).
- A computed number is visually distinct from a user-entered or assumed value.

## 8. Key screens (mobile + desktop)

### 8.1 Dashboard / Home
Recent projects, "resume analysis," pinned reports, quick actions (New analysis, Upload data, Continue lesson), and system trust indicators (compute engine status, standards loaded).

- **Mobile:** vertical feed of cards; primary "＋ New" is the center tab.
- **Desktop:** responsive card grid + a right column of activity/notifications.

### 8.2 New Analysis (wizard) — the core "do work" flow

```
Step 1 Domain     Step 2 Test/Method   Step 3 Standard    Step 4 Inputs/Data
Step 5 Review & assumptions            Step 6 Run → Results
```

- Standard is chosen explicitly (Step 3) and its citation is shown *before* compute — reinforcing the "cited, not mixed" principle.
- **Mobile:** one step per screen, progress dots at top, sticky "Next."
- **Desktop:** left step-rail, form center, live "what will be computed / from which clause" preview on the right.

### 8.3 Analysis Results + Provenance

```
┌ Results ─────────────────────────┐  ┌ Inspector ───────────────┐
│ φ' = 24.32°    ✓ computed         │  │ φ' ← Mohr-Coulomb fit     │
│ c' = 25.82 kPa ✓ computed         │  │ inputs: σ1,σ3 (2 tests)   │
│ [Mohr circles + failure envelope] │  │ formula: τ = c' + σ'tanφ' │
│ Assumptions: drained, saturated ⚠ │  │ standard: BS 1377-8 cl4.2 │
│ [ Add to report ]  [ Trace all ] │  │ script: geotech/triaxial  │
└──────────────────────────────────┘  │        @ v0.1.0 (hash…)   │
                                       └───────────────────────────┘
```

- Every value carries ✓/⚠ and a tap/click → provenance.
- **Mobile:** results stack; "Trace" opens the inspector as a bottom sheet.

### 8.3a Worked Calculation (viewable, cross-checkable math)

Every computed value is expandable into its full derivation so a user can confirm accuracy by hand. This is a **hard requirement**, not an optional detail (see [GUARDRAILS.md](GUARDRAILS.md) §4).

```
┌ Worked Calculation · φ′ ─────────────────────────────────────┐
│ 1  Stress point (test 1)                                     │
│      s = (σ₁+σ₃)/2 = (320+100)/2 = 210 kPa                   │
│      t = (σ₁−σ₃)/2 = (320−100)/2 = 110 kPa                   │
│ 2  Stress point (test 2)                                     │
│      s = 380 kPa ,  t = 180 kPa                              │
│ 3  Failure envelope fit          [BS 1377-8, cl. 4.2] ⓘ      │
│      t = a + s·tan(α)    (least-squares over points)         │
│      → tan(α) = 0.4118 ,  a = 23.5294 kPa                    │
│ 4  Effective friction angle                                  │
│      φ′ = arcsin(tan α) = arcsin(0.4118) = 24.32°            │
│ 5  Effective cohesion                                        │
│      c′ = a / cos(φ′) = 23.5294 / cos(24.32°) = 25.82 kPa    │
│                                       [ Copy ]  [ Export ]   │
└──────────────────────────────────────────────────────────────┘
```

- Each step shows the **symbolic formula**, the **same formula with values substituted**, and the **intermediate result with units** (rendered with KaTeX + tabular figures).
- Steps carry a **CitationChip** where a clause backs them; rounding is stated explicitly.
- Available on **every** result, in results view, provenance panel, and optionally embedded as a report appendix.
- **Mobile:** opens as a full-height bottom sheet; each step's math scrolls horizontally inside its own container so the page never scrolls sideways.
- **Desktop:** shown inline in the inspector or as an expandable section under the ResultCard.
- Plots expose their underlying data ("view data" / "export") so a chart can be independently re-plotted.

### 8.4 Report Studio
Left: report outline/sections. Center: live preview (paginated). Right: insert computed blocks, plots, citations. Top: Draft → Review → Sealed status with sign-off. Enforces academic-tone guardrails with inline nudges when banned phrasing is detected.

### 8.5 Knowledge Archive
Browse by **standard family** (Eurocode, BS, ACI, ASTM, AASHTO, IS, Local/Africa) × **domain**. Search returns clause + formula + which compute module implements it. Never blends standards silently; results are labeled by source.

- **Desktop:** two-pane (facets left, results right, excerpt in inspector).
- **Mobile:** faceted drill-down with a search bar and filter sheet.

### 8.6 Learn hub & Lesson player
Paths → lessons. A lesson interleaves concept text, a **FormulaBlock**, the **CitationChip** to the standard, and a **live sandbox** where the student edits inputs and the *real* engine recomputes and re-plots. Checkpoints/quizzes reference real computed values.

- **Mobile:** concept scrolls, sandbox is a focused card; run button sticky.
- **Desktop:** split view — reading pane left, live sandbox right.

### 8.7 Data upload
Template download per test, drag-drop, a validation preview table (green rows OK, red rows with the specific Pydantic error), and a "fix inline or re-upload" path.

## 9. Accessibility

- WCAG 2.2 AA contrast for text and UI; never encode meaning in color alone (pair with icon/label).
- Full keyboard operability; visible focus rings; logical tab order; skip-to-content link.
- Proper roles/ARIA for tabs, dialogs, sheets, steppers; live regions announce compute completion and validation errors.
- Respect `prefers-reduced-motion` and `prefers-color-scheme`.
- Touch targets ≥ 44×44 px; form fields have persistent labels (not placeholder-only).
- Numbers use tabular figures and explicit units for screen-reader clarity.

## 10. States: empty, loading, error, offline

- **Empty:** each surface has a purposeful empty state with a primary action (e.g., "No analyses yet — start one").
- **Loading:** skeletons that match final layout; compute shows a determinate/stepwise progress ("retrieving standard → running script → generating plot").
- **Error:** specific, non-blaming, actionable (Pydantic messages surfaced verbatim but humanized). Physical anomalies flagged in danger color with an explanation.
- **Offline / low-bandwidth:** global badge; core calcs run locally via Pyodide where available; queued actions sync on reconnect (Pillar 9).

## 11. Performance & delivery

- Mobile-first CSS, code-splitting per route, lazy-load heavy viz/KaTeX, cache standards excerpts.
- PWA installable; offline shell; optimistic UI for safe actions.
- Ship the smallest set of web fonts (Inter + JetBrains Mono) with proper fallbacks.

## 12. Deliverables for design handoff

- Token file (`globals.css`) + `tailwind.config.ts` (this scaffold provides stubs).
- Component inventory (§7) → implemented in `apps/web/src/components/ui` and feature folders.
- Screen specs (§8) → routes under `apps/web/src/app/(app)/…`.
- A future Figma library mirroring these tokens/components (optional).

---

*See also: [PROJECT_BRIEF.md](PROJECT_BRIEF.md) · [ARCHITECTURE.md](ARCHITECTURE.md) · [COMPUTE_MODULES.md](COMPUTE_MODULES.md)*
