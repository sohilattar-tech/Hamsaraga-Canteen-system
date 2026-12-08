# Hamsaraga Canteen CRM — Apple.com Design Theory Redesign Blueprint (Figma)

> **Target Product:** Hamsaraga Hospital Canteen Token CRM (`crm/`)  
> **Primary Focal Screen:** **Analytics & Reports** (`#tab-analytics`)  
> **System Screens Covered:** **Staff Directory** (`#tab-staff`), **Settings & Audit Log** (`#tab-settings`), **Sign In**, and **Modals**  
> **Core Principle:** The content is the canteen token data (redemptions, staff quotas, audit events), not the chrome.

---

## Figma Builder Cheat Sheet (Pin Above Your Canvas)

| Token / Rule | Light Mode (Primary) | Dark Mode (First-Class Theme) | Strict Usage Rule |
| :--- | :--- | :--- | :--- |
| **Canvas Background** | `#F5F5F7` | `#0B0C0E` | Neutral page canvas behind all cards and tables. |
| **Base Surface (Flat)** | `#FFFFFF` | `#16181D` | Cards, sidebar, sticky topbar (`rgba(255,255,255,0.82)` + `12px` blur), table containers. |
| **Subtle Surface / Row Hover** | `#FAFAFC` / `#F2F2F5` | `#1E2028` / `#262933` | Table header tint, nested window cards, row hover. |
| **Hairline Border** | `#E5E5EA` | `#2C2F36` | `1px solid` on flat cards, inputs, table dividers. Never thick colored borders. |
| **Primary Text** | `#1D1D1F` | `#F5F5F7` | Headings, KPI figures, table cell primary values. **Never use `#384798` for body copy.** |
| **Secondary Text** | `#6E6E73` | `#A1A1A6` | Labels, subtitles, chart axis ticks, metadata. |
| **Tertiary / Placeholder** | `#8E8E93` | `#6E6E73` | Input placeholders, timestamps, disabled controls. |
| **Primary Accent (`#384798`)** | `#384798` (hover `#2E3B80`) | `#5B6EE1` (AA contrast on dark) | **ONLY:** 1 Primary CTA per screen, active sidebar nav marker, input focus ring (`rgba(56,71,152,0.24)`), toggle checked state, primary chart series. |
| **Utility Accent (`#d5a54c`)** | `#d5a54c` (text `#1D1D1F` or `#8C6820` on light) | `#E0B45C` | **ONLY:** Targeted utility/action controls (`Export to CSV`, `Edit`, `Back`, `SUPER_ADMIN` dot). **Never** on card top-borders, modal borders, or alternating chart bars. |
| **Semantic Status (Strict)** | Success `#1E8E3E` (`#E8F5E9`) · Warning `#B45309` (`#FEF3C7`) · Error `#D92D20` (`#FEE4E2`) | Success `#34C759` (`#142A1B`) · Warning `#FF9F0A` (`#2D2212`) · Error `#FF453A` (`#2E1618`) | Strictly for live status (`Active`/`Verified`, `Low balance`/`Syncing`, `Inactive`/`Error`). Never decorative. |
| **Typeface** | `Inter` (or `SF Pro Display` / `SF Pro Text`) | Same | Single sans-serif family everywhere; `tabular-nums` on all metrics, quotas, IDs, dates. |
| **5-Size Type Scale** | `32/45` (Display KPI, 700, `-0.025em`) · `24/34` (Page H1, 600, `-0.02em`) · `18/26` (Section H2, 600, `-0.01em`) · `14/20` (Body/Table/Input, 400–500, `0em`) · `12/18` (Caption/Label, 500, `+0.01em`) | Same | Line-height `1.4–1.5x` across scale. **Sentence case** everywhere (including table headers). |
| **Spacing Grid** | **8pt base** (`8, 16, 24, 32, 48px`) + `4px` micro-step | Same | `8–12px` inside data groups; `24–32px` between sections; `1280px` max content width. |
| **Corner Radii (2 only)** | **`8px`** flat elements (buttons, inputs, cards, pills/chips) · **`14px`** elevated layers (modals, popovers, dropdowns, toasts) | Same | Keep flat surfaces at `8px` and floating overlays at `14px`. |
| **Elevation / Shadow** | **Flat cards/tables:** `none` (`1px solid #E5E5EA`) · **Floating only:** `0 12px 32px rgba(0,0,0,0.10), 0 2px 6px rgba(0,0,0,0.04)` | **Floating only:** `0 16px 40px rgba(0,0,0,0.45)` | No shadows on static cards, KPIs, or tables. |
| **Icons** | **Lucide** (or SF Symbols), `1.75px` stroke, `20px` nav / `16px` action | Same | One stroke family throughout; replace raw `&times;` text with matching `X` icon. |
| **Motion** | `180ms cubic-bezier(0.2, 0.8, 0.2, 1)` (range `150–250ms`) | Same | Modals, table filter updates, inline field save feedback. No bounce or looping chrome. |

---

## Audit of Current CRM (`crm/`) vs. Redesigned Rules

Inspecting `crm/index.html`, `crm/css/style.css`, `crm/js/analytics.js`, `crm/js/staff.js`, and `crm/js/settings.js` highlights five concrete sources of visual noise to remove in Figma:

1. **Color Over-Saturation:** `style.css` currently sets `color: var(--navy)` (`#384798`) as the default body text color, adds `4px` navy/gold top borders to KPI cards and modals, puts a `3px` gold border on the sidebar, colors the sync pill gold, and alternates navy/gold bars and 4-color doughnut segments in Chart.js.
2. **Competing CTAs:** Analytics & Reports currently stacks `Export to CSV` (`btn-gold`), `Print Report` (`btn-primary`), and `Refresh Data` (`btn-outline`) in the same visual field, while Staff Directory pairs `Bulk CSV Onboarding` (`btn-gold`) right next to `+ Add Employee` (`btn-primary`).
3. **Flat vs. Elevated Confusion:** Static KPI cards and table cards carry box shadows (`--shadow-sm`), while three different corner radii (`16px`, `12px`, `8px`) are mixed across controls.
4. **Casing & Density:** Table `<th>` headers use `ALL CAPS` (`text-transform: uppercase`), and many headings use Title Case (`Live Analytics & Reports`, `Meal-Wise Distribution`) instead of natural sentence case.
5. **Mixed Iconography:** Navigation uses inline `stroke-width="2"` SVGs while close buttons render text `&times;` and action buttons lack unified icons.

---

## The 8 Pillars Applied to Hamsaraga Canteen CRM

### 1. Typography
- **Single Family:** `Inter` everywhere (or `SF Pro` in macOS/Figma), with `font-variant-numeric: tabular-nums` enabled on all KPI numbers, token balances, receipt IDs, and timestamps so columns align vertically.
- **Strict 5-Size Scale (`1.4–1.5x` line-height):**
  1. **Display / Hero KPI (`32px / 45px`, Weight `700`, Tracking `-0.025em`):** Focal KPI figure only (e.g., `Today's tokens redeemed`).
  2. **Page Title (`24px / 34px`, Weight `600`, Tracking `-0.02em`):** Topbar view title (`Analytics & reports`, `Staff directory`, `Settings & audit log`).
  3. **Section Header (`18px / 26px`, Weight `600`, Tracking `-0.01em`):** Card titles (`Transaction history`, `Department consumption`, `Meal time windows`).
  4. **Body / Table / Input (`14px / 20px`, Weight `400` regular / `500` medium, Tracking `0em`):** Table cells, input values, button labels, descriptions.
  5. **Caption / Form Label / Table Header (`12px / 18px`, Weight `500`, Tracking `+0.01em`):** Form labels above fields, table column headers, helper text, timestamps.
- **Hierarchy & Casing:** Distinguish importance by size (`32` vs `18` vs `14` vs `12`) and weight (`700`/`600` vs `400`) + neutral gray `#6E6E73`, never by coloring text `#384798`. Use **sentence case** everywhere (`Receipt ID`, `Meal category`, `Today's tokens redeemed`, `Save configuration`).

### 2. Color (Strict Restraint)
- **90% Neutral Canvas:** `#F5F5F7` canvas, `#FFFFFF` flat panels, `#1D1D1F` primary text, `#6E6E73` secondary text, `#E5E5EA` hairlines.
- **Intentional `#384798` Usage (Primary Interactive & Active):**
  - The **one** primary solid button per screen (`#384798` fill, `#FFFFFF` text).
  - Active sidebar nav indicator (subtle `#F2F3F9` row tint + `3px` left `#384798` indicator pill + `#384798` icon/text).
  - Input focus ring (`2px solid rgba(56, 71, 152, 0.25)`), active checkbox/toggle track (`#384798`), and primary data bar/arc in charts.
- **Intentional `#d5a54c` Usage (Minimal Utility / Edit / Export / Back):**
  - Strictly scoped to secondary utility/action controls where requested: e.g., `Export to CSV` download action, `Edit` row action icon/link, `Back` navigation affordance inside drill-downs, or a `6px` `SUPER_ADMIN` role dot.
  - Accessibility rule: Because white text on `#d5a54c` fails contrast (`~2.3:1`), use `#d5a54c` either as an outlined/tinted utility button (`#FDF8EE` fill, `1px solid #d5a54c`, `#1D1D1F` text + `#9E7422` icon) or as a clean `#8C6820` / `#d5a54c` icon + `#1D1D1F` label.
- **Semantic Status Only:**
  - Green (`#1E8E3E` on `#E8F5E9`): `Active`, `Digital verified`, `Synced`.
  - Amber (`#B45309` on `#FEF3C7`): Low remaining tokens (`<= 5`), `Syncing`.
  - Red (`#D92D20` on `#FEE4E2`): `Inactive`, `0 remaining`, inline validation errors.
  - Meal categories (`Breakfast`, `Lunch`, `Coffee / Tea`, `Dinner`) in tables are rendered as plain neutral text or subtle neutral `#F2F2F5` tags (`#1D1D1F` text) — **not** navy/gold badges.
- **Dark Mode:** First-class Figma Variable mode (`Light` / `Dark`) using true charcoal neutrals (`#0B0C0E` / `#16181D` / `#1E2028`), `#F5F5F7` text, `#5B6EE1` dark-adapted indigo, and `#E0B45C` gold utility accent.

### 3. Spacing, Grid & Whitespace
- **8pt Grid (`4px` micro-step):** Every gap, padding, and margin is a multiple of `8px` (`8, 16, 24, 32, 48`), using `4px` only for tight label-to-input (`4px`) or inline icon-to-text (`6–8px`) pairings.
- **Constrained Canvas:** Center main content inside `max-width: 1280px` with `32px` outer horizontal padding (`16px` on mobile) so wide monitors never stretch tables edge-to-edge.
- **Deliberate Proximity:**
  - **Tight inside data groups:** `4px` between form label and input; `8px` between KPI label, value, and subtitle; `12px` vertical padding in table rows (`12px 16px`).
  - **Open between groups:** `24px` vertical gap between major screen zones (Hero KPI → Secondary Strip → Charts → Transaction History); `16px`–`24px` card internal padding.

### 4. Shape & Elevation
- **Two Radii Only:**
  - `8px` for all flat controls and surfaces: buttons, text inputs, selects, filter bars, flat cards, table containers, status pills (or `999px` only if strictly for tiny 6px status dots).
  - `14px` for elevated floating layers: modals (`Add/Edit Employee`, `Reset PIN`, `Bulk CSV`), dropdown menus, detail popovers, and toast notifications.
- **Flat Base, Floating Depth:**
  - Sidebar, KPI cards, chart cards, and tables sit **flat** on `#FFFFFF` with `1px solid #E5E5EA` borders and **zero shadow**.
  - Topbar (`64px` height) uses translucent white `rgba(255, 255, 255, 0.82)` with `backdrop-filter: blur(12px)` and a `1px solid #E5E5EA` bottom hairline.
  - Floating modals/popovers/toasts use the **single** diffuse shadow (`0 12px 32px rgba(0, 0, 0, 0.10), 0 2px 6px rgba(0, 0, 0, 0.04)`) over a neutral `rgba(0, 0, 0, 0.32)` scrim with `4px` blur.

### 5. Hierarchy & Progressive Disclosure
- **One Clear Focal Point + One Primary CTA per Screen:**
  - **Analytics & Reports:** Focal point = `Today's tokens redeemed` hero card + today's live activity; Primary CTA = `Export to CSV` (or `Print report` demoted to neutral secondary button).
  - **Staff Directory:** Focal point = searchable staff quota table; Primary CTA = `+ Add employee`.
  - **Settings & Audit Log:** Focal point = Meal time windows & counter configuration; Primary CTA = `Save configuration`.
- **Progressive Disclosure:** Keep table rows scannable (6–7 clean columns max, no stacked button clutter). Clicking a transaction row or `Edit` opens a clean modal/slide-over drawer with full per-meal quota breakdown (`Breakfast`, `Lunch`, `Dinner`, `Coffee / Tea`) and verification details.

### 6. Reusable Component System
Build these **exact 6 Figma components** with Light/Dark variants:
1. **Button (`height: 36px` compact / `40px` standard, `radius: 8px`, `padding: 0 16px`, `14px Medium`):**
   - `Primary`: `#384798` fill, `#FFFFFF` text (max 1 per view).
   - `Secondary`: `#FFFFFF` fill, `1px solid #D1D1D6`, `#1D1D1F` text (e.g., `Print report`, `Refresh`, `Cancel`, `Bulk CSV`).
   - `Utility / Accent (#d5a54c)`: `#FDF8EE` fill, `1px solid #d5a54c`, `#1D1D1F` text, `#8C6820` icon — or icon-text utility button for `Export to CSV`, `Edit`, `Back`.
   - `Ghost / Text`: transparent fill, `#6E6E73` text (hover `#1D1D1F` on `#F2F2F5`), used for `Reset` filters or `Back`.
2. **Flat Card (`#FFFFFF`, `1px solid #E5E5EA`, `radius: 8px`, `padding: 20px–24px`, no shadow).**
3. **Form Input / Select (`height: 40px`, `radius: 8px`, `1px solid #D1D1D6`, `#FFFFFF` fill):** Label (`12px Medium #6E6E73`) always placed `4px` above input. Focus state: `1.5px solid #384798` + `3px` outer ring `rgba(56, 71, 152, 0.16)`.
4. **Status Pill (`height: 24px`, `radius: 8px`, `padding: 0 8px`, `12px Medium`):** `6px` semantic dot + label (`Active`, `Inactive`, `Verified`).
5. **Data Table (`#FFFFFF` container, `radius: 8px`, `1px solid #E5E5EA`):** `40px` `#FAFAFC` header row (`12px Medium #6E6E73`, sentence case), `48px` body rows (`14px Regular #1D1D1F`), `1px solid #EFEFF4` row dividers, tabular numerals.
6. **Elevated Modal (`max-width: 560px`, `#FFFFFF`, `radius: 14px`, floating shadow):** Header (`18px Semibold` + `X` icon button), `24px` padded form body, footer with `Secondary Cancel` + `Primary Save`.

### 7. Iconography
- Standardize on **Lucide** (`stroke-width: 1.75`, rounded caps/joins) at `20px` in sidebar navigation and `16px` inside buttons/inputs.
- Replace raw text symbols (`&times;`, `+`) with matching `X` and `Plus` stroke icons.
- Never mix filled and outline icons for the same role; hospital emblem stays a single crisp `28x28` rounded-`8px` `#384798` square with white cross stroke.

### 8. Motion & Interaction
- **Timing:** `180ms cubic-bezier(0.2, 0.8, 0.2, 1)` (within `150–250ms` window) across all state transitions.
- **Purposeful Transitions:**
  - Modal open/close: fade scrim `0 → 1` + dialog scale `0.97 → 1` over `200ms`.
  - Table filter / tab switch: `150ms` opacity cross-fade (`0.6 → 1`), no slide-in theatrics.
  - Button hover/press: subtle background shift (`150ms`) + `scale(0.985)` on active press.
  - Save confirmation: inline `Saved` status pill fade (`180ms`) rather than jarring banners.

---

## Screen-by-Screen Figma Frame Specs

### Frame 1 (Primary Focal Screen): `Analytics & Reports` (`1440 x 900` Desktop · `390 x 844` Mobile)

**Layout Structure (Left `240px` Flat Sidebar + Fluid Main Canvas `max-width: 1280px`):**
- **Sidebar (`240px`, `#FFFFFF`, `1px solid #E5E5EA` right border):**
  - Brand lockup at top (`Hamsaraga Hospital` `14px Semibold #1D1D1F`, `Canteen CRM` `12px #6E6E73`).
  - 3 flat nav items (`40px` height, `8px` radius): `Analytics & reports` (active: `#F2F3F9` fill, `3px` `#384798` left bar, `#384798` icon + text), `Staff directory`, `Settings & audit log`.
  - Footer: signed-in user name + tiny `#d5a54c` dot for `SUPER_ADMIN` + quiet `Logout` ghost button.
- **Sticky Topbar (`64px`, translucent blur):**
  - Left: `Analytics & reports` (`24px Semibold #1D1D1F`) + subtitle `Live canteen token consumption` (`12px #6E6E73`).
  - Right: Neutral sync indicator (`Ready` with `6px` green `#1E8E3E` dot) + Secondary `Refresh` icon-button (`36px`).
- **Focal Zone (Hero KPI + 3 Secondary Metrics — `16px` grid gap):**
  - **Left/Lead Hero Card (`col-span-2` or prominent `1.4fr` card):** `Today's tokens redeemed` — `32px Bold #1D1D1F` (`tabular-nums`), concise supporting line (`Across all active counters`), and a clean inline 4-item breakdown strip (`Breakfast`, `Lunch`, `Coffee / Tea`, `Dinner`) separated by `1px` hairlines.
  - **2 Secondary Flat Cards (`1fr` each):**
    1. `Active staff`: `24px–32px` figure + muted `Total directory: --` caption.
    2. `Monthly tokens used`: `24px–32px` figure + muted `Current calendar month` caption.
  - *(All KPI cards are flat `#FFFFFF`, `1px solid #E5E5EA`, `8px` radius — no colored top borders.)*
- **Charts Zone (`24px` below KPIs, 2-column grid `1fr 1.25fr`, `16px` gap):**
  - **Chart 1 (`Meal distribution`):** Clean neutral doughnut using muted slate-to-indigo tonal ramp (`#384798`, `#6E7CC2`, `#A8B1DE`, `#D6DAE8`) — **no** jarring navy/gold clash; center total readout in `#1D1D1F`.
  - **Chart 2 (`Department consumption`):** Horizontal or vertical bars in a **single** neutral tone (`#D6DAE8`) with only the top/hovered department highlighted in `#384798`. Minimal `#E5E5EA` dashed horizontal gridlines only.
- **Transaction History Zone (`24px` below charts, full-width flat card):**
  - **Card Header:** Left `Transaction history` (`18px Semibold`) + `Showing X of Y records` (`12px #6E6E73`). Right: Secondary `Print` button (`#FFFFFF`, hairline border) + Single Primary/Utility `Export to CSV` button (`#384798` solid fill OR `#FDF8EE` + `#d5a54c` border with `#1D1D1F` text — choose **one** standout CTA here so they never compete).
  - **Filter Bar (`12px` gap, labels `12px Medium #6E6E73` above `40px` inputs):** `From date`, `To date`, `Department`, `Meal category`, `Search` (flex-grow), plus `Ghost` `Reset` button.
  - **Flat Table (`8` columns, sentence case headers, `48px` row height):** `Receipt ID`, `Date & time`, `Emp ID`, `Employee name`, `Department`, `Meal`, `Tokens left`, `Verification`. Meal category uses plain `#1D1D1F` text (or neutral `#F2F2F5` pill); verification uses semantic green `Verified` pill. Clicking a row reveals full receipt/token details in a clean popover/drawer.

---

### Frame 2: `Staff Directory` (`#tab-staff`)

- **Topbar:** `Staff directory` (`24px Semibold`) + `Manage quotas, PINs, and onboarding` (`12px #6E6E73`).
- **Action Header (inside flat card):**
  - Left: `Staff & quotas` (`18px Semibold`) + `X employees loaded` (`12px #6E6E73`).
  - Right: `Bulk CSV` (`Secondary` `#FFFFFF` button with upload icon) + `+ Add employee` (**Single Primary `#384798` CTA**).
- **Filter Bar:** `Search employee` (flex-grow), `Department`, `Status` (`All`, `Active`, `Inactive`).
- **Staff Table:**
  - Columns: `Emp ID`, `Name`, `Department`, `Allowed meals`, `Monthly quota`, `Remaining`, `Status`, `Actions`.
  - **Progressive Disclosure:** Instead of rendering 4 multi-colored meal chips in every row, show compact neutral text/pills (`B 15 · L 15 · D 15 · C 30` in `#6E6E73`, `tabular-nums`) and semantic `Active` / `Inactive` status pill.
  - **Row Actions:** Clean `Edit` utility button (subtle `#8C6820`/`#d5a54c` accent icon + label) + `Reset PIN` secondary/ghost action (or `•••` overflow menu on narrow screens).
- **Modals (`14px` radius, diffuse floating shadow):**
  - `Add / Edit employee` modal (`560px` max-width, 2-column form grid, labels above inputs, `Cancel` Secondary + `Save employee` Primary `#384798`, inline validation banner in semantic red).
  - `Reset PIN` modal (`400px` compact dialog, numeric 4-digit input + `Random` inline ghost button).
  - `Bulk CSV onboarding` modal (`680px` wide dialog, file input + `Download sample CSV` secondary link + flat preview table + `Upload to sheet` Primary `#384798`).

---

### Frame 3: `Settings & Audit Log` (`#tab-settings`)

- **Topbar:** `Settings & audit log` (`24px Semibold`) + `Meal windows, counter QR, and admin activity` (`12px #6E6E73`).
- **Section 1 — Meal Time Windows & Counter Config (Flat Card, `max-width: 920px`):**
  - **Strict Enforcement Row:** Clean neutral `#FAFAFC` surface with `1px solid #E5E5EA` hairline (remove old yellow `#d5a54c` fill!) + `#384798` toggle switch on the right.
  - **Counter QR Input:** `Canteen counter QR code` label above `40px` monospace-friendly input.
  - **2x2 Meal Window Grid:** 4 identical flat sub-cards (`Breakfast`, `Lunch`, `Coffee / Tea`, `Dinner`) with `Start` and `End` time inputs (`8px` radius, `16px` padding).
  - **Footer:** Single Primary `#384798` CTA (`Save configuration`).
- **Section 2 — Read-Only Audit Log (`24px` below Section 1, Flat Card):**
  - Header: `Audit log` (`18px Semibold`) + `X entries` (`12px #6E6E73`), paired with compact search input (`220px`) and `Refresh` secondary button.
  - Flat 6-column table: `Timestamp`, `Admin`, `Role`, `Action`, `Target`, `Details` (`14px` regular `#1D1D1F`, `tabular-nums`, muted `#6E6E73` for details).

---

### Frame 4: `Sign In` (`#login-screen`)

- Centered single elevated card (`400px` width, `14px` radius, floating shadow) on `#F5F5F7` neutral canvas.
- Compact header: `28x28` `#384798` hospital emblem + `Hamsaraga Hospital` (`18px Semibold`) + `Canteen HR & Admin CRM` (`12px #6E6E73`). Remove decorative role pills above the form.
- Clean 3-field stack (`Admin username`, `Password / PIN` with inline `Show` toggle, `Access level` select) with `4px` label-to-input spacing and `16px` field-to-field spacing.
- Single Primary `#384798` CTA (`Sign in`, `40px` height, `8px` radius).
