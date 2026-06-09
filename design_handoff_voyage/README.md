# Handoff: Voyage — AI Travel Photo Album

## Overview
**Voyage** is a local, AI-powered travel photo album app. Users organize photos into per-trip albums; an on-device AI auto-tags every photo into categories (**Scenery, People, Food & Drinks, Animals**) so no manual sorting is needed. This package documents two primary screens plus their empty/loading states:

1. **Dashboard / Home** — a grid of trip albums with a "New Trip" creation area.
2. **Album Gallery** — the inside of one trip: header, sort toggle, category filter pills, a responsive masonry photo grid, a full-screen lightbox, and delete affordances.
3. **Empty state** (album with no photos) and **AI processing / skeleton** states.

The aesthetic is **editorial & gallery-like**: lots of whitespace, photos are the hero, warm cream paper tones with a terracotta accent, serif display headlines over a grotesk sans body.

---

## About the Design Files
The files in this bundle are **design references created in HTML/React-via-Babel** — runnable prototypes that demonstrate the intended look, layout, and interactions. **They are not production code to copy directly.** They use in-browser Babel transpilation, global `window` assignment to share components, and a stock-photo service for imagery — none of which belong in a real app.

Your task is to **recreate these designs in the target codebase's environment** using its established patterns, component library, routing, and state management. If no codebase exists yet, choose an appropriate stack (the design maps cleanly to React + CSS-in-JS / Tailwind / CSS Modules, or to any component framework) and implement there.

The prototype is split into modules purely for authoring convenience:
- `app-data.jsx` — mock trips + photos
- `app-ui.jsx` — icons, the `Img` component (with fallback + `natural` mode), `Button`, `CatTag`, `AIChip`, `Eyebrow`, the `CAT_LABEL` display-name map
- `app-cards.jsx` — the three folder-card variants + "New Trip" creator + card kebab menu
- `app-states.jsx` — `PhotoTile`, `SkeletonTile`, `ProcessingBanner`, `EmptyState`
- `app-overlays.jsx` — `ConfirmDialog`, `Lightbox`
- `app-screens.jsx` — `TopBar`, `Dashboard`, `Gallery`, `SortToggle`, `CatPill`
- `app-main.jsx` — app shell: routing (dashboard ⇄ gallery), trips state, delete-album flow, and the Tweaks panel wiring

---

## Fidelity
**High-fidelity (hifi).** Final colors, typography, spacing, radii, shadows, and interactions are specified. Recreate the UI pixel-accurately using your codebase's libraries. The only placeholder is imagery — see **Assets**.

Note: the prototype includes a "Tweaks" panel (dark mode, accent swatches, headline font, corner radius, grid density, and a folder-card-style switcher). That panel is a **design-exploration tool, not a product feature** — do not ship it. Pick the committed values (defaults below) unless the user says otherwise. The default folder-card style is **editorial**.

---

## Design Tokens

### Color — Light (default)
| Token | Value | Use |
|---|---|---|
| `--bg` | `#faf9f6` | app background (warm cream) |
| `--surface` | `#ffffff` | cards, menus, dialogs |
| `--surface-2` | `#f4f2ec` | insets, skeleton base, pill backgrounds |
| `--ink` | `#1c1b19` | primary text (warm near-black) |
| `--ink-soft` | `#56514a` | secondary text |
| `--ink-mute` | `#938c80` | tertiary text, meta |
| `--border` | `#e9e3d8` | hairline borders |
| `--border-strong` | `#dcd4c6` | stronger borders, dashed dropzone |
| `--accent` | `#c2703d` | terracotta — primary actions, active states |
| `--accent-ink` | `#ffffff` | text/icon on accent |
| `--accent-tint` | `color-mix(in srgb, var(--accent) 15%, #fff)` | accent chips, soft buttons |
| danger | `#d4452b` (text/solid), `#fbeae6` (tint) | destructive actions |

### Color — Dark
| Token | Value |
|---|---|
| `--bg` | `#15130f` |
| `--surface` | `#1f1c17` |
| `--surface-2` | `#27231c` |
| `--ink` | `#f2eee6` |
| `--ink-soft` | `#bbb3a5` |
| `--ink-mute` | `#807a6d` |
| `--border` | `#322d25` |
| `--border-strong` | `#3d3830` |
| `--accent-tint` | `color-mix(in srgb, var(--accent) 26%, #1b1813)` |

The accent is theme-independent (terracotta in both). Dark mode is optional; ship if your product supports it.

### Typography
Load via Google Fonts: **Newsreader** (serif display), **Spectral** (alt serif, used for the postcard card variant), **Hanken Grotesk** (sans body/UI), **JetBrains Mono** (mono, for meta/eyebrows/counts).

| Role | Family | Weight | Notes |
|---|---|---|---|
| Display headline | `Newsreader`, Georgia, serif | 500 | letter-spacing ≈ `-.01em` to `-.022em`; hero up to 52px, page title 44px |
| Body / UI | `Hanken Grotesk`, system-ui | 400–700 | default text |
| Mono meta | `JetBrains Mono` | 400–500 | dates, counts, eyebrows (uppercase, letter-spacing `.04–.14em`), keyboard hints |

`--headline` CSS var holds the display family so it can be themed.

### Radius (default scale)
| Token | Value | Use |
|---|---|---|
| `--radius` | `18px` | cards, dialogs, dropzone |
| `--radius-sm` | `11px` (≈ radius × .62) | buttons, pills-as-rect, photo tiles, inputs |
| `--radius-xs` | `8px` (≈ radius × .42) | menu items, small chips |
| pill | `99px` | tags, filter pills, icon buttons, avatars |

### Shadows
| Token | Value |
|---|---|
| `--shadow-sm` | `0 1px 2px rgba(28,27,25,.04), 0 1px 3px rgba(28,27,25,.05)` |
| `--shadow-md` | `0 4px 14px rgba(28,27,25,.06), 0 2px 6px rgba(28,27,25,.05)` |
| `--shadow-lg` | `0 18px 40px -12px rgba(28,27,25,.22), 0 6px 16px -8px rgba(28,27,25,.16)` |
| lightbox image | `0 30px 70px -20px rgba(0,0,0,.7)` |

### Spacing & layout
- Page container: `max-width: 1240px`, side padding `38px`, centered.
- Trip grid: CSS grid, `repeat(auto-fill, minmax(300px, 1fr))`, gap `18px` (regular density). Collapses to 1 column under 560px.
- Photo grid: CSS **columns** (masonry), `column-width: 248px`, `column-gap: 22px`; each tile `break-inside: avoid` with `margin-bottom` = gap.
- Density presets (the committed value is **regular**): cozy `{tile 200, gap 16, cardMin 240}`, regular `{248, 22, 300}`, airy `{320, 28, 360}`.
- Standard easing for movement: `cubic-bezier(.2,.7,.3,1)`; durations 0.18s (micro), 0.25–0.3s (cards), 0.6–0.65s (image scale).

### Categories
Data keys (stable): `Scenery`, `People`, `Food`, `Animals`.
**Display labels** (via `CAT_LABEL` map): `Food` → **"Food & Drinks"**; all others display as-is. Always render the label, never the raw key, in the UI. Each category has a line-icon (scenery = mountains/sun, people = two figures, food = fork/spoon, animals = paw).

---

## Screens / Views

### 1. Top Bar (persistent on both screens)
- Sticky, height 64px, translucent bg (`color-mix(--bg, transparent 18%)`) + `backdrop-filter: blur(14px)`, bottom hairline border.
- **Left:** logo — a 30px terracotta rounded-square (radius 9) holding a white pin icon, followed by wordmark **"Voyage"** in Newsreader 600, 20px. Clicking returns to the dashboard.
- **Right:** a faux search field (pill, `--surface`, 230px wide) reading "Search trips & photos" with a search icon and a `⌘K` mono hint chip; then a 34px circular avatar with a terracotta→mauve gradient (`linear-gradient(135deg, #c2703d, #9a6f8f)`). Search is presentational in the prototype — wire it up or stub it.

### 2. Dashboard / Home
**Purpose:** browse all trips, create a new one.

**Layout (top to bottom):**
1. **Hero** (padding 54px top): mono eyebrow "YOUR LIBRARY"; then a row that justifies a serif headline *"Every journey, beautifully kept."* (Newsreader 500, 52px, max-width 620) against right-aligned **stats**. Stats are **Trips** (count of non-upcoming trips) and **Photos** (sum of all photo counts) — each a 30px Newsreader number over a mono uppercase label. (An "AI categories" stat was intentionally removed — do not re-add.)
2. **New Trip band** — a 2-column grid (`1.55fr / 1fr`, gap 18):
   - **QuickCreate** card (`--surface`, radius `--radius`, padding 22, `--shadow-sm`, with a soft blurred accent-tint blob top-right): an `AIChip` "instant sorting", a serif sub-headline *"Name your next adventure"*, and a row with a text input (placeholder "e.g. Tuscany Road Trip") + a terracotta arrow submit button. Enter or click creates.
   - **NewTripCard** — a dashed-border tile that on hover fills solid terracotta and lifts. Contains a rounded-square plus icon, the serif title "New Trip", and a one-line description. Both creators open the upcoming/new trip.
3. **"All trips"** section header (serif 26) with a right-aligned grid icon + "N albums" count.
4. **Trip grid** of **FolderCard**s.

**FolderCard** — three variants exist; **default = editorial**. All share: cover image with `aspect-video` (16:9) region, hover lift `translateY(-4px)` + shadow `sm → lg` over 0.3s, and a **kebab (⋯) actions button** top-right.
- **Editorial (default):** cover on top (16:9); a translucent white "📍 place" chip top-left; on hover a bottom gradient + an "Open album →" pill bottom-right. Below the cover (padding 16/18): serif title 21.5px; a meta row of `date · count` ("📷 248 photos", or a terracotta-dot "Upcoming" for empty trips); then wrapped category **CatTag** pills.
- **Overlay:** full-bleed cover (aspect 16:11), dark bottom gradient, place chip top-left, title + meta in white overlaid at the bottom; cover scales 1.05 on hover.
- **Postcard:** a mounted print — outer card padding 12 with an inner framed cover (aspect 16:10); below, an *italic* serif title, mono "PLACE · DATE", and the count badge. Lifts with a slight `-0.4deg` rotation on hover.

**Card kebab menu** (click ⋯, NOT hover): a dropdown with **Open album**, **Download all**, divider, **Delete album** (danger red). The ⋯ button is always clickable (subtle at rest, opaque on hover). The menu closes on **outside-click or Escape — never on mouse-leave** (this was a real bug; do not gate the button on hover state or close on mouseleave).

**Cover for upcoming/empty trips:** a diagonal hatch pattern with a centered calendar icon and mono "NO PHOTOS YET".

### 3. Album Gallery
**Purpose:** view, filter, sort, enlarge, and delete photos inside one trip.

**Layout:**
1. **Breadcrumb** — "← All trips" text button (returns to dashboard).
2. **Header row** (padding, bottom hairline border): left — a meta line "📍 place · date" (mono date) and the serif album title (44px); right — the **SortToggle** then the **Upload Photos** button.
3. **Filter + status row:** left — filter **CatPill**s `[All] [Scenery] [People] [Food & Drinks] [Animals]`, each with icon, label, and a count chip; only categories present are meaningful (counts come from current photos). Right — an `AIChip` "N photos auto-tagged" (or, while processing, a mono "tagging in progress" with sparkle).
4. **Photo grid** — masonry (CSS columns) of **PhotoTile**s; while uploading, **SkeletonTile**s are appended.

**SortToggle** — a single rect button (`--surface`, border): mono "DATE" label, then "Newest"/"Oldest" (min-width 64 so width doesn't jump), then a terracotta swap icon that rotates 180° when toggled. Toggling reverses the photo order.

**CatPill** — pill button; **active** = solid terracotta with white text + count chip at 22% white; inactive = `--surface` with hairline border, hover → `--surface-2`. Count chip is mono.

**PhotoTile** — a `figure`, `break-inside: avoid`, radius `--radius-sm`, hairline border, `--shadow-sm`. The image uses each photo's natural **aspect ratio** (varies: 3/4, 4/5, 1/1, 4/3, 3/2) for masonry rhythm. **Hover micro-interactions:** tile lifts `translateY(-3px)` + shadow → `lg`; the image scales to 1.06 over 0.65s; a gradient scrim fades in carrying — top: a category chip (icon + label) and two circular glass buttons (**heart** toggle, **trash** = delete); bottom: the photo title + mono date. (AI confidence % was intentionally **removed** — show date only. Do not re-add a confidence readout.) Clicking the tile opens the lightbox.

### 4. Lightbox (full-screen photo viewer)
- Fixed overlay, `rgba(12,10,8,.93)` + blur, column layout, z above everything.
- **Top bar:** left — a glass category chip (icon + label) and a mono "index / total"; right — circular **Delete** (turns danger-red on hover) and **Close** (× , i.e. a rotated plus) buttons.
- **Stage:** centered image showing the **whole photo** — size it to its natural dimensions, capped at `max-height: 74vh` and `max-width: min(1280px, 90vw)`, width/height auto (do **not** use `object-fit: cover` here; the full image must be visible, never cropped). Rounded corners + heavy shadow. Below it: serif title + mono date caption. Left/right circular **nav arrows** sit outside the image, vertically centered.
- **Filmstrip:** horizontal row of 58px thumbnails at the bottom; the active one has a terracotta border and full opacity, others are 50% opacity. Click to jump.
- **Keyboard:** ← / → step photos, **Esc** closes. Body scroll is locked while open.
- Deleting from the lightbox keeps it open on a neighbouring photo, or closes if none remain.

### 5. Empty State (album with zero photos)
- A large dashed-border drop zone (radius `--radius`, padding 72/32). Border + bg highlight to terracotta/accent-tint on drag-over.
- Centered: a small **stacked-photos motif** (a fanned stack of mini cards, top one holding an image icon), a serif heading "This album is empty" (becomes "Drop to upload" while dragging), a one-line description mentioning auto-tagging into scenery / people / food / animals, then two buttons — **Upload Photos** (solid) and **Import a folder** (ghost) — and an `AIChip` "auto-sorted on upload".
- Drop or click triggers the upload+processing flow.

### 6. AI Processing / Loading
- **ProcessingBanner** (shown above the grid during upload): `--surface` card with a terracotta sparkle badge wrapped by a spinning ring; "Analyzing your photos…" with a mono "done / total"; a sub-line "Detecting scenes, faces & food — sorting into categories"; and a terracotta **progress bar** (fills `done/total`).
- **SkeletonTile**: pulsing (`pulse-soft` 1.8s) placeholder with a left-to-right **shimmer** sweep and a horizontal **terracotta scan line** that travels top→bottom (`scan` 2.2s), plus a faint centered image icon. Appended to the grid, one per in-flight photo; each resolves into a real PhotoTile as the AI "finishes" it.

---

## Interactions & Behavior
- **Routing:** dashboard ⇄ gallery, controlled by app state `{ view, trip }`. Logo and breadcrumb return home. Scroll resets to top on route change.
- **Create trip:** opens the gallery for the new/upcoming trip (in the real app: create an empty album record, route into it, land on the Empty State).
- **Upload (simulated):** on click/drop, push N skeleton tiles and a ProcessingBanner; reveal photos one-by-one on a ~520ms interval, decrementing skeletons and advancing the progress bar; clear banner ~650ms after the last. In production, replace this timer with real upload + on-device inference, but keep the same progressive-reveal UX.
- **Filter:** clicking a CatPill filters the grid to that category (data key), label shown via `CAT_LABEL`.
- **Sort:** toggles newest/oldest by reversing order; animate the swap icon.
- **Delete photo:** trash on tile or in lightbox → **ConfirmDialog** ("Delete this photo?", red confirm) → removes from album.
- **Delete album:** card ⋯ menu → "Delete album" → **ConfirmDialog** (title `Delete "<name>"?`, body names the photo count) → removes the card; album count updates live.
- **ConfirmDialog:** centered modal over a blurred scrim; Cancel (ghost) + danger confirm; **Enter** confirms, **Esc** cancels; click-scrim cancels.
- **Hover/micro-interactions:** see PhotoTile and FolderCard above. All respect `prefers-reduced-motion: reduce` (the prototype disables animations/transitions under it — preserve this).

## State Management
- `route: { view: 'dashboard' | 'gallery', trip }`
- `trips: Trip[]` (so albums can be deleted)
- `pendingTrip` / `pendingPhoto` — the item awaiting delete confirmation (drives ConfirmDialog open state)
- Per-gallery: `sortNew: boolean`, `cat: 'All' | CategoryKey`, `photos: Photo[]`, `processing: { done, total } | null`, `skelCount: number`, `lbIndex: number | null` (lightbox position within the current filtered+sorted view)
- Favorites are local per-tile boolean in the prototype — promote to real persisted state if favorites are a product feature.

### Data shapes (see `app-data.jsx`)
```
Trip   = { id, name, place, date, count, tags: CategoryKey[], cover: {kw,lock}|null, palette, upcoming? }
Photo  = { id, cat: CategoryKey, aspect: "w / h", title, date, lock /* + real image ref in prod */ }
```
(`kw`/`lock` are stock-photo lookup keys — replace with real image URLs/blob refs. `conf` existed but is no longer displayed; drop it.)

## Assets
- **Imagery is placeholder.** The prototype's `Img` component fetches from a keyword stock service (`loremflickr`) with a deterministic `picsum.photos` fallback. **Replace `Img` entirely** with your real image pipeline (user uploads / local files / thumbnails). Keep its two useful behaviors: (a) a graceful fallback/placeholder while loading or on error, and (b) a **`natural` mode** that renders an image at its own aspect ratio capped by max-width/height — used by the lightbox so photos are never cropped. The grid uses `object-fit: cover` within each tile's aspect-ratio box.
- **Icons** are inline SVG (1.6 stroke, `currentColor`, 24-viewbox) defined in `app-ui.jsx`: pin, search, arrow, upload, swap, sparkle, grid, calendar, image, check, chevron, dots, heart, expand, folder, trash, download, and the four category icons (scenery, people, food, animals/paw). Swap for your icon library (e.g. Lucide) — equivalents exist for all.
- **Fonts:** Newsreader, Spectral, Hanken Grotesk, JetBrains Mono (Google Fonts).
- No raster brand assets; the logo is an icon + text wordmark.

## Files (in this bundle)
- `VoyageAI.html` — entry; CSS tokens + keyframes live in its `<style>`. Open this to run the prototype.
- `app-data.jsx`, `app-ui.jsx`, `app-cards.jsx`, `app-states.jsx`, `app-overlays.jsx`, `app-screens.jsx`, `app-main.jsx` — see module list above.
- `tweaks-panel.jsx` — the exploration-only Tweaks panel (do **not** ship).

To run the reference: open `VoyageAI.html` in a browser (it transpiles JSX in-browser via Babel — fine for reference, not for production).
