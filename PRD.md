# SCR!PTS — Product Requirements & Project Playbook

> **This is the core document of the project.** It is the single source of truth for what
> SCR!PTS is, how it should feel, what we're building, and in what order. Read it before
> doing any work in this repo.
>
> **It is a living document.** Nothing here is frozen — the vision, scope, stack, and
> roadmap can and will change as we learn. When a decision changes, **update this file in
> the same change** so it never goes stale. If something you're building contradicts this
> doc, either the code is wrong or the doc is — stop and reconcile before continuing.

**Status:** Canonical · Launch Version
**Owner:** Heath (founder, SCR!PTS)
**Last meaningful update:** 2026-10-02 (flat $55 launch price, taxes and shipping included)

---

## Core Vision

SCR!PTS is not a website. SCR!PTS is a **browser-based pixel-art world inspired by Pokémon FireRed**.

The player does not browse pages — the player explores locations and discovers products naturally through exploration.

The site functions simultaneously as:

- a Pokémon-style game
- a digital flagship store
- a creative universe
- a music-inspired world
- a hidden underground fashion space

It should feel like **"I started a game,"** never **"I opened an online store."** The store is simply the first location inside the world; future expansions become *locations*, not pages.

The world should feel: nostalgic, mysterious, creative, music-driven, fashion-focused, alive. Every room handcrafted, every interaction intentional, every product discovered rather than marketed.

> **Final philosophy:** The player enters a game → explores a world → discovers a brand → and *only then* realizes they can buy something.

### The game / commerce boundary (read this)

The world is a **game**, but commerce runs on **normal ecommerce pages**. The two layers are deliberately separated:

- **Game layer (Phaser):** the Lobby and the Basement. Movement, NPCs, dialogue, props, lounge, music, mobile controls, discovery. This is where the *feeling* lives.
- **Web layer (Next.js pages):** product pages, cart, checkout, and the Lobby's rack inventory page. Standard ecommerce — fast, familiar, conversion-friendly.

The handoff: the player **discovers** products inside the game, then **interacting drops them onto a normal web product page** to actually buy. The game sells the brand; the web layer closes the sale. We do not rebuild checkout inside Phaser.

---

## Experience Flow

### 1. Loading sequence
- Opens to a **loading screen** leading into an **"Enter to play"** prompt — kept simple, not a complex cinematic boot.
- Tone is still game-like (black screen, pixel aesthetic, music fading in), but the goal is a clean, fast entry, not a long sequence.
- Music slowly fades in. The user immediately understands: *"I'm entering a game."*
- *Open:* exact framing of the prompt / how much pre-game animation we keep is still being decided. Default to minimal for launch.

### 2. Title screen
- Inspired by Pokémon FireRed. **Side-view, full-body, cinematic** camera (emotional energy of the Gojo/Geto walking scene).
- Features **Heath + Scribbs** walking side-by-side through a city at night, both in headphones listening to music, neither speaking. Animation **loops continuously**.
- Feeling: effortless, nostalgic, confident, emotional, adventurous — the beginning of a journey.
- **City never static** — something always moving:
  - **Foreground:** cars passing, rain puddles, reflections, floating music notes
  - **Midground:** flickering storefronts, SCR!PTS posters, graffiti, collection teasers, hidden symbols
  - **Background:** moving trains, city skyline, apartment lights, animated billboards, traffic lights
- **Easter eggs** hidden throughout: SCR!PTS posters, Scribbs graffiti, hidden Basement symbols, future-collection silhouettes, album references, secret lore clues. Most users shouldn't notice them immediately.
- **Music** is one of the most important elements — soundtrack should feel dreamlike, emotional, late-night, inspiring, nostalgic. Goal: make users *want* to stay on the title screen.

### 3. Start screen
- Displays `SCR!PTS` with a softly pulsing **START**.
- Input: Enter / Z / Space / Mouse Click / Mobile A Button.

### 4. Transition into game
- On START: screen fades, city ambience fades, footsteps continue briefly, music transitions, player enters the SCR!PTS store.
- Control transfers to **Scribbs**. The adventure begins.

---

## Player & Controls

### Player character
- Every user controls **Scribbs** (the player's avatar — all interactions occur through Scribbs).
- **No account, no setup** — the player immediately begins exploring.

### Controls
**Desktop:**
```
Arrow Keys = Move
WASD       = Move
Z          = Interact
X          = Cancel
Enter      = Confirm
Space      = Interact
```

**Mobile** — inspired by the Delta emulator:
- Transparent overlay interface: **D-Pad, A Button, B Button**.
- Should feel like a **handheld console, not a mobile website**.

---

## Main Store (the hub)

The SCR!PTS store is the main hub; the player can freely explore.

**Layout:** Entrance · Display Tables · Clothing Racks · Poster Wall · Lounge Area · Checkout Desk · Back Hallway · Hidden Basement Stairs

### Clothing racks
Racks represent product collections and live in the Lobby. Walking up and interacting (A / Z / Space) transitions the player out of the game and onto a **normal ecommerce inventory page** — a standard white, 12-column-grid product listing. From there the player opens a **normal ecommerce product page** to view images, descriptions, pricing, select size/color, check stock, and add to bag.

The *discovery* is in-world; the *transaction* is standard web. Cart and checkout are reachable from both the inventory page and the product page. A top-left back button returns the player to the Lobby.

### Display tables
Showcase featured pieces, best sellers, hero products, seasonal highlights. Interaction reveals additional information.

### Mannequins
Showcase new arrivals, upcoming collections, key products — visual storytelling.

### Poster walls
Contain photoshoots, campaign imagery, collection stories, creative inspirations, future teasers, artist references — they build the SCR!PTS universe.

### The cast
The store is populated by **five named, hand-drawn characters** — no anonymous
background shoppers. Dialogue updates with future collections.

| Character | Where | Behaviour |
|---|---|---|
| **Scribbs** | everywhere | The player's avatar |
| **Heath** | behind the checkout | Greets you on first entry; walks the counter at checkout |
| **Heath** | the Basement | A second, independent instance guarding the secret rack |
| **Teo** | the vertical clothing rail | Browses — shuffles a couple of tiles up and down |
| **TP** | sofa ↔ checkout | Walks a fixed route across the shop floor |
| **Karl** | beside the sofa | Stands and talks |

Every character is authored as 4 facings × 3 walk frames and imported by
`scripts/import-sprites.py`; left and right are distinct art, never mirrored.

### Lounge area (interactive lore zone)
The Lounge is an **interactive lure environment** — not an optional/hidden afterthought. It's where the SCR!PTS universe deepens and where the brand's external channels live.

- **Lore & atmosphere:** interactable props and dialogue surface hidden stories, references, and world-building. This is the emotional heart of the Lobby.
- **Music:** a speaker prop in the lounge is interactable (on/off toggle + volume slider). Multiple tracks play across the Lobby rather than one global track.
- **Social links:** screens/props in the lounge open SCR!PTS social channels (Instagram, TikTok) in a new tab on interact.
- **Vinyl:** decoration only — sets the mood, no interaction required.

### Checkout desk
A pixel desk in the Lobby. Walking up and interacting (A / Z) takes the player straight to the **normal ecommerce cart / checkout page** — no scripted gate, no Yes/No dialogue required to proceed. The desk is simply an in-world entry point to the standard cart.

*Optional flavor:* a pixel version of **Heath** can stand behind the desk for personality, but interacting routes to the real ecommerce cart rather than a game menu.

---

## The Basement

The **most important location** in SCR!PTS — and the **main game experience**. The Lobby introduces the world; the Basement is where the actual game-feeling payoff happens. It is designed to create **mythology *and* a moment**: the player has to *find* the products, then *choose* one.

### The Basement Philosophy
The Basement is not a collection, not a category, not accessible through navigation, not advertised — **it is discovered**. Only users who physically find the hidden staircase gain access.

The goal is to make users feel like they **found something they were never supposed to find** — driving exclusivity, mystery, community discussion ("Yo, did you know there's a hidden room?"), organic discovery, and increased exploration.

### Discovery & transition
- Entry is via **normal in-shop staircases on the sides of the Lobby** — discrete and unmarked. No signs, no nav, no prompts. Found only through exploration.
- Two staircases, both on the sides of the room, both unmarked.
- On entering: screen fades, music changes, lights flicker, environment darkens. Player should feel *"I wasn't supposed to find this."*

### The Basement experience (core mechanic)
This is the signature interaction of the whole project — a **Pokémon "choose your starter" moment**, reskinned as fashion.

1. The player explores the Basement and **finds the products** in the world (they are not handed over on entry).
2. A **Basement NPC** gates the moment, telling the player to interact with the pieces — e.g. *"...You found them. Go on — take a look at what's down here."*
3. Interacting opens a **special in-game clothing rack** the player can **swipe through** — the equivalent of choosing from three Poké Balls, but as a rack of pieces. This stays inside the game layer and *feels* like part of the world.
4. **Selecting a specific piece** drops the player onto a **normal ecommerce product page** (same structure as the Lobby's product pages) to actually buy.

So: discovery + NPC + swipeable rack = game layer. Product selection onward = normal web.

### Basement NPC
> *"...Wait. How did you find this place? Most people never make it down here. Since you're already here... go on — take a look at the pieces."*

The NPC's job is to frame the choose-your-piece moment, not to deliver a wall of lore.

### Basement rules (hard requirement)
Basement products **cannot** be searched, recommended, appear in navigation, appear in collections, or appear on the homepage. **They only exist inside the Basement.** The basement product pages are **`noindex, nofollow`** with no nav link anywhere.

### Basement contents
A small, curated set of hidden pieces (launch: ~2–3) — limited products, rare collectibles, experimental pieces, concept items, unreleased designs.

---

## Layer & Page Summary

| Zone | Layer | What happens | Cart access | Back |
|---|---|---|---|---|
| Loading / Enter to play | Game | Simple entry into the world | — | — |
| Lobby | Game (Phaser) | Explore, NPCs, lounge, music, social links, racks, checkout desk | Via checkout desk → cart | N/A |
| Lounge | Game (Phaser) | Interactive lore, music toggle, social links (new tab) | — | N/A |
| Rack inventory | Web page | Normal ecommerce listing (white, 12-col grid) | Visible on page | Top-left button → Lobby |
| Product page | Web page | Normal ecommerce product page | Visible on page | Top-left → inventory/basement |
| Basement | Game (Phaser) | Find products, NPC, swipeable special rack | Via product selection | Standard back |
| Basement product | Web page | Normal ecommerce product page (`noindex,nofollow`) | Visible on page | Top-left → Basement |
| Cart / checkout | Web page | Normal ecommerce + Stripe | — | Top-left button |

**Rule of thumb:** Lobby and Basement are the game. The moment a product listing or product page opens, the player is on a normal web page.

---

## Technical Architecture

### Frontend
- **Next.js** (application structure) + **React** + **TypeScript**
- **Phaser 3** (gameplay)

### Game engine — Phaser 3
Browser-native, Pokémon-style movement, tilemaps, lightweight, mobile-friendly, easy deployment.

### Pixel art pipeline
Aseprite · Tiled · Photoshop · Illustrator.

**Production resolution:** 32px native environment tiles and approximately
32×40px compact overworld characters, rendered only at integer scale with smoothing disabled.
World positions and collision remain grid-based. Character and prop art stays
behind the art registry so visual upgrades never rewrite room logic. Production
atlases should use PNG + JSON frame metadata; deterministic code-authored art is
allowed for assets that benefit from exact palette and grid control.

The character direction is original anime-fashion editorial: model-like
proportions, distinctive hair silhouettes, visible SCR!PTS garments, and subtle
idle/walk personality. Third-party game sprites may be studied for readability
but cannot be copied, traced, extracted, or shipped.

### Backend
- **Supabase** + **PostgreSQL** + **Next.js API Routes**
- Stores: products, inventory, orders, variants, images, customers.

### Payments — Stripe Checkout
Supports cards, Apple Pay, Google Pay. Stripe handles security, fraud protection, payment processing.

**Flat pricing.** Every shirt has one price, **$55** at launch, and that price includes shipping. The live database is the price authority; `LAUNCH_PRICE` in `lib/products.ts` is what a re-seed writes and what the dev fallback and the admin's new-variant default use. Checkout adds no shipping: no shipping rate is sent to Stripe, so Checkout shows no shipping row. US sales tax is **added on top** where it applies: every line item is priced `tax_behavior: 'exclusive'` with **Stripe Tax** (`automatic_tax: { enabled: true }`) turned on (decided 2026-11-06; it was `'inclusive'` from 2026-10-29 until then, carving tax out of the $55 so margin would have shrunk in registered states). Stripe Tax tracks sales-by-state against economic nexus thresholds; until a state has an active registration in the Stripe Tax dashboard it adds $0 there, and once a state is registered Stripe adds that state's tax at checkout automatically — no code change, and the full $55 stays with SCR!PTS. Import duties, VAT, or customs fees charged by a destination country on international orders are the customer's responsibility and are not part of the price. The product page and cart drawer say "Shipping included · Sales tax added at checkout where it applies"; the cart page, order emails and back office show the shipping line as "Included"; the Purchasing and Delivery policies spell out the tax and import-duty position. Refunds are for the full amount paid, since there is no separate shipping charge to deduct. **Every order carries its tax amount** (`orders.tax`, migration `0012_order_tax.sql`; the webhook reads it from the Checkout session's `total_details.amount_tax`), and the order emails and the back-office drawer print a "Sales tax" row between Shipping and Total whenever it is more than zero, so a taxed order still adds up. Zero tax shows no row at all. Migration `0012` must be applied to the live project **before the first state is registered**; the code tolerates the column arriving later only while every order's tax is zero.

### Email — Resend
Order confirmations, shipping notifications, contact forms. Every new order also sends a **staff copy** to the studio inbox (`ORDER_NOTIFY_EMAIL`, else the address inside `EMAIL_FROM`) with the items, sizes, ship-to address and a back-office link, since fulfilment is placed by hand on Tapstitch.

### Hosting
Primary: **Vercel**. Alternative: Cloudflare Pages.

### Admin system
Custom SCR!PTS dashboard at protected route **`/admin`**: add / edit / delete products, upload images, manage inventory, manage pricing, view orders, manage Basement products. **No developer needed for future product drops.**

Products are modelled Shopify-style as **options → variants**: a product declares up to three options (e.g. Size, Colour), and every combination of option values generates a variant carrying its own SKU, stock count, and price/compare-at/cost. There is no hand-set "status" field on a product — **availability is derived** from the variants themselves (sellable stock present, or backorder allowed, falls through to sold-out). Editing options in the admin (add/remove/rename/reorder a value, add/remove an option) reconciles the variant list live, preserving stock and hand-edited SKUs on every surviving combination and seeding new ones at zero stock. The full product editor is a **dedicated full-page route** (`/admin/products/[id]/edit`), not a slide-over drawer — it holds the options editor, a variant table (desktop) / variant cards (mobile), and the product's other sections (media, pricing, organization, etc).

The storefront catalog ships with **12 products** — 8 in the inventory collection and 4 in the Basement — one per emotion/colourway pair. Each product carries a single **Size** axis; the product detail page links **sibling colourways** as separate products, with stock-aware size selection layered on top.

---

## Feasibility Report

| Feature | Difficulty | Launch Version |
|---|---|---|
| Title Screen | Medium | Yes |
| Movement | Easy | Yes |
| Store Map | Easy | Yes |
| Product System | Medium | Yes |
| Cart | Medium | Yes |
| Stripe Checkout | Easy | Yes |
| Admin Dashboard | Medium | Yes |
| Inventory System | Medium | Yes |
| Mobile Controls | Medium | Yes |
| NPC Dialogue | Easy | Yes |
| Lounge | Easy | Yes |
| Basement | Medium | Yes |
| Product Try-On | Medium | Version 2 |
| Archive Room | Easy | Later |
| Music Room | Easy | Later |

---

## Risks & Mitigations

| # | Risk | Mitigation |
|---|------|-----------|
| 1 | Too much world, not enough shopping | Products must remain easily discoverable |
| 2 | Mobile optimization | Build mobile-first alongside desktop |
| 3 | Scope creep | Launch V1 before adding new locations |

---

## Development Roadmap

### Version 1 — SCR!PTS Launch
Loading animation · title screen · Heath + Scribbs intro · playable Scribbs · main store · NPCs · product racks · display tables · lounge · checkout desk · Stripe checkout · custom admin · hidden Basement · Basement products · mobile controls.

### Version 2 — Brand Depth
Product try-on system · additional NPC stories · more lore · improved animations · expanded easter eggs.

### Version 3 — World Expansion
Collection Archive Room · Music Room · rooftop access · additional city areas · deeper world building.

---

## Change Log

Record meaningful changes to this playbook here so the project's direction has a history.

- **2026-06-25** — Adopted Heath's fully-custom flagship-game blueprint as the canonical PRD. Replaced the earlier Shopify-handoff "vibe layer beside the store" proposal; commerce is now fully in-house (Next.js + Supabase + Stripe + custom `/admin`), and the game *is* the store.
- **2026-06-25** — **Reconciled with locked UX decisions.** Defined the game-layer / web-layer boundary: Lobby + Basement are Phaser game; product listings, product pages, cart and checkout are normal ecommerce. Clothing racks now route to a normal ecommerce inventory/product page (not an in-game menu). Loading simplified to a loading screen + "Enter to play" prompt. Lounge upgraded from optional/hidden to an **interactive lure zone** with lore, music toggle, and social links. Checkout desk now routes straight to the normal ecommerce cart (Heath dialogue optional flavor only). **Basement promoted to the main game experience**: discover products by exploring → Basement NPC → swipeable "choose your piece" special rack (Pokémon starter-ball moment) → selecting a piece opens a normal ecommerce product page. Added a Layer & Page Summary table.
- **2026-06-28** — **Added the canonical brand bible [`BRAND.md`](./BRAND.md)** (from Heath's Brand Identity doc) — audience, positioning, personality, voice, fonts (Pixel Operator Bold / Fashion Whacks / Inter·Geist), and colour tokens (`#0D0D0D`, `#F7F7F5`, `#FF8AC7`, `#FF4FA3`, `#6F6F73`). It must always be followed for design/copy; `CLAUDE.md` now requires reading it each session. Clarified the rack interaction: it opens an **AWGE-style editorial shopping interface**. **Map v2** captured in `docs/world-map-notes.md`: three areas (Main, Basement, Lounge); Lounge is now a **music/vinyl lounge** (vinyl desk + speakers); display tables & mannequins kept; Basement reached via stairs hinted by a book + a poster-button.
- **2026-06-28** — **v0 app scaffold landed.** Stood up the Next.js 15 + React 19 + TypeScript + Phaser 3 + Tailwind + Vitest foundation with brand tokens as a single source of truth and the **swappable-visuals architecture** (world data separated from an art registry). One playable placeholder Main room: Scribbs moves on a tile grid, camera follows, and rack/checkout/stairs tiles fire a stub interaction. Spec: `docs/superpowers/specs/2026-06-28-app-scaffold-design.md`; plan: `docs/superpowers/plans/2026-06-28-app-scaffold.md`. Still stubs/TODO: real art, AWGE shopping UI, Supabase/Stripe/Resend, `/admin`, mobile D-pad, Lounge + Basement rooms.
- **2026-07-12** — **Locked the production visual direction.** Upgraded the game from mixed 16px/external sprite inputs to an original 32px SCR!PTS art system: 32×48 model-proportioned characters, six fashion/anime hairstyle families, garment-specific NPC styling, higher-resolution architectural tiles/racks/core fixtures, animated Heath walk frames, localized light pools and dust, plus an original rainy-city title loop. Added the explicit rule that third-party game art is reference-only and may never be copied or shipped.
- **2026-07-12** — **Gen 4/5 overworld refinement.** After researching PokeMMO's current player-sprite and vanity construction as reference only, expanded Scribbs to 12 directional frames (four phases per direction), expanded Heath's profile walk to four phases, and added a passing-pose lift plus arm/leg counter-swing. Replaced procedural floor-logo drawing with a native 96px nearest-neighbour derivative of the canonical 480px SCR!PTS master, and biased the camera toward the world ahead so the full mark stays visible on mobile.
- **2026-07-12** — **Compact character direction locked from supplied reference.** Changed characters only from 32×48 model proportions to 32×40 Gen 4-overworld proportions: heads occupy roughly half the silhouette, with shorter torsos/limbs, larger shoes, compact facial placement, and direction-specific hair. Environment, racks, logo, lighting, camera, and UI were deliberately unchanged.
- **2026-07-28** — **Console shell redesigned.** Mobile overlay now features a flat #FF4FA3 pink shell across all devices with black SCR!PTS strip, seamless symmetric D-pad, black A/B buttons with pink letters, DMG-style blank-pill utilities with printed labels, and flat mute/? icons. Speaker-dot motif and shell cart removed; Delta emulator aesthetic refined for product-forward interaction.
- **2026-07-30** — **Admin dashboard prototype shipped.** Hidden back office at a secret slug (no auth yet — auth arrives with Supabase): Overview stats, product management with real-model add/edit drawer and image dropzones, order management with live status changes; all mock state in a localStorage-persisted provider, ready to swap internals for Supabase.
- **2026-07-31** — **Admin v2 shipped.** Order detail drawer (customer contact/address, line items with thumbnails, totals, payment badge, status timeline with auto-stamping), product gallery images (front/back + up to 6), and Overview analytics (stat deltas, traffic + revenue SVG charts, top products, status and customer breakdowns) — still mock-data, localStorage v2 schema.
- **2026-07-31** — **Admin metric drill-downs shipped.** Each Overview stat card opens a full SaaS-style detail page (/metrics/revenue·orders·aov·visitors): 7/14/30d range toggle, large charts with hover value readouts and day ticks, per-metric breakdowns (revenue by product, payment split, status mix, avg items, high/low orders, conversion rate, top pages, device split) and range-filtered drill-down tables. Stats logic extracted to lib/admin/stats.ts; traffic mock extended to 30 days.
- **2026-07-31** — **Admin responsive UX pass.** Three breakpoints (phone <640 / tablet / desktop ≥1024): phone bottom nav replaces the sidebar, tables become stacked cards, and drill-downs gained a sticky header (back + metric + range pills) plus a dedicated headline stat card with a delta chip. Fixed tables bleeding past their card borders and values wrapping mid-token.
- **2026-08-01** — **Admin rebuilt around a Shopify-style product variant model.** Products now declare options (e.g. Size, Colour) that expand into variants, each with its own SKU, stock, and pricing; the old hand-set product status field is gone — **availability is derived** from variant stock/backorder state. The product editor moved from a slide-over drawer to a **dedicated full-page route** with an options editor and a variant table/cards. The storefront catalog now ships **6 products**, and the product detail page gained a **colourway swatch picker** for choosing a variant directly. Products-list table rows were also consolidated to a single stretched-link click target per row (was four redundant links) for cleaner keyboard/screen-reader navigation.
- **2026-08-01** — **Five-character cast + FireRed walk cycle.** Replaced the one-authored-player/six-procedural-NPC setup with five hand-drawn characters — Scribbs (player), Heath (checkout + a second instance in the Basement), Teo (browsing the vertical rail), TP (walking a sofa↔checkout route) and Karl (beside the sofa). All procedural character art was deleted from `hiresArt.ts`; the cast now loads from authored PNGs via `art/characters.ts` and `scripts/import-sprites.py`, which scales every character to a common content height so the cast is one size. Movement moved to a shared `WalkCycle`: one stride held per tile with the feet alternating, neutral only at a standstill, ~250ms/tile, plus FireRed **turn-in-place** (a tap turns, only a held press walks). Patrolling NPCs run on a new `NpcActor` that holds position when blocked rather than clipping through. Spec: `docs/superpowers/specs/2026-08-01-five-character-cast-design.md`.
- **2026-08-03** — **Catalog split one product per colourway.** `migrateProducts` now groups by `collection|emotion|colorway`, so the catalog is **12 products** (8 inventory + 4 Basement) with a single **Size** axis each, keeping the original pre-split slugs (`anxiety-white`). The PDP's colourway swatch picker is replaced by **"Other colourways"** links to sibling products, and `LEGACY_SLUG_REDIRECTS` inverts to send merged slugs (`/products/anxiety`) to that emotion's White colourway. The admin now seeds from `ALL_PRODUCTS`, so the **Basement's 4 products reach the back office for the first time**, managed in the same list with a Collection column and filter. Storage key bumped to `scripts-admin-v3` (the v2 payload's ids, slugs and axes no longer match). Spec: `docs/superpowers/specs/2026-08-01-catalog-split-and-basement-admin-design.md`.
- **2026-09-03** — **API layer + database foundations landed.** Stood up the server side the project never had: a Postgres schema (`supabase/migrations/0001_init.sql`) transcribed from `types/product.ts` and `lib/admin/types.ts`, Row Level Security as the real access boundary, a `lib/server/` data-access layer, zod request validation, and REST routes under `app/api/` for the admin's five mutations plus cart resolution and newsletter signup. Back-office authentication arrives via Supabase Auth with an httpOnly session cookie and a `middleware.ts` gate — the slug is no longer the only protection. **Basement membership moved from the free-text `collection: 'Basement'` string to an explicit `isBasement` boolean**, which now drives both the RLS policies and a `noindex, nofollow` tag on Basement product pages — closing a live violation of the PRD's hard requirement, since those four pages had been prerendered as publicly indexable HTML. The cart stops pricing itself from the bundle and asks `/api/cart/resolve`, so the server is the price authority — the same seam Stripe will use. Until Supabase credentials exist, reads fall back to the seed catalog so the app still runs, while writes return 503 rather than pretending to save. Stripe and Resend remain out of scope, with `stripe_session_id` reserved on `orders` as the webhook's idempotency key. Plan: `.claude/plans/okay-so-now-lets-immutable-lerdorf.md`.
- **2026-09-06** — **Console footing plinth on the handheld layouts.** The mobile shell's bottom controls (mute · SOCIALS · INVENTORY · ?) were white marks on the flat grey shell body, floating loose on an empty deck with nothing behind them, and the landscape bar padded `env(safe-area-inset-bottom)` *inside* a fixed-height bar — so on an iPhone the row squeezed and the home indicator sat on top of it. Added a **footing plinth** (`components/shell/Footing.tsx`): a `#0D0D0D` band pinned to the base of the deck with a `#FF8AC7` hairline along its top edge, mirroring the black wordmark strip under the LCD so the shell reads as bezel · body · footing. The plinth's height *absorbs* the bottom safe-area inset instead of padding it off the row, so the home indicator lands on black and the buttons keep their full 44px targets. Portrait moved SOCIALS/INVENTORY off the mid-deck onto the plinth (matching landscape) and centres the D-pad/A-B clusters in the space above it. Desktop is unchanged.
- **2026-09-07** — **Reverted the footing plinth.** The black bottom band read as a control bar bolted on, not part of the handheld — the shell is meant to be one flat grey body. Removed `components/shell/Footing.tsx` and the `FOOTING_*` tokens; both handheld layouts go back to the earlier arrangement — utility marks printed straight on the grey body, D-pad + A/B up top in portrait, SOCIALS + INVENTORY centred below them, mute / ? in the bottom corners. The contrast and safe-area concerns the plinth addressed are noted but the flat body is the intended look. The A/B face buttons also move to the brand Bebas Neue letterform.
- **2026-09-06** — **Order emails, a four-status lifecycle, and back-office email editing.** Customers previously received nothing after paying — the order landed in Postgres and the buyer was told none of it. Added transactional email via **Resend** (`lib/server/email.ts`, templates in `lib/server/emails/`): an order confirmation sent by the Stripe webhook, a shipping notice, and a thank-you sent when an order is marked delivered. Sends are **awaited but never allowed to fail their trigger** — a dead API key must not cost an order — and both triggers are idempotent: `createPaidOrder` now returns `{ order, created }` so a webhook replay can't email twice, and `setOrderStatus` reports whether the status actually changed. Order status moved from the old two-state model to **paid → making → shipped → delivered** (`0004_order_lifecycle.sql`), with `making` covering the window after Heath places the order with Tapstitch; badge colours encode urgency (red → amber → blue → green). Email copy is no longer in the code: an `email_copy` table (`0005_email_copy.sql`) plus an **Emails** tab in the back office lets Heath edit subject and body for all three templates himself, one at a time behind a tab switcher, with defaults in `lib/server/emails/defaults.ts` as the fallback. Seeded demo orders now carry a visible **sample-data notice** so fabricated revenue can't be mistaken for real. Newsletter sending stays out of scope — it needs list management and unsubscribe handling. Plan: `.claude/plans/okay-so-now-lets-immutable-lerdorf.md`.
- **2026-09-25** — **Pre-launch security hardening.** Patched every known vulnerability in shipped dependencies (`npm audit --omit=dev` is clean): Next.js 15.5.19 → 15.5.26 (critical advisory), `sharp` and `nanoid` bumped, and Next's bundled `postcss` overridden to 8.5.28 rather than jumping to Next 16. Remaining audit findings are dev-only test tooling (`vitest`/`vite`), which never ships. Added site-wide security headers in `next.config.mjs`: a Content Security Policy that loads everything from `'self'` (fonts are self-hosted, Stripe is a redirect), `frame-ancestors 'none'` + `X-Frame-Options: DENY` so the back office can't be clickjacked, HSTS, `nosniff`, a strict referrer policy, and a Permissions-Policy that disables camera/mic/location. The back office's email preview iframe is now sandboxed. Card data never touches SCR!PTS (Stripe hosted Checkout); customer data is protected by Supabase RLS plus the server-only service role. Account-level hardening (2FA everywhere, `ADMIN_EMAIL` set in production, Supabase sign-ups disabled) is the remaining launch checklist.
- **2026-10-02** — **Flat pricing: taxes and shipping included.** Decided that each shirt carries one all-in price. Checkout already charged zero shipping and no tax, but the cart said "calculated at checkout" and the policies promised tax would be shown, so the copy was reconciled: cart drawer and cart page now say shipping is included, the product page states it under the price, order emails read "Included" instead of "Free", the Stripe shipping option is labelled "Shipping included", and the Purchasing and Delivery policies describe tax-inclusive pricing with import duties abroad excluded. Ship-to list unchanged (14 countries).
- **2026-10-02** — **Flat pricing follow-ups from review.** Stripe rendered the zero-cost rate as "Free" beside its label, so checkout now sends no shipping rate at all. The Purchasing policy says *US* sales tax (non-US import taxes stay with the customer) and drops the "original shipping charges are non-refundable" sentence, which had nothing to apply to. A shared `lib/money.ts` formats prices (`$44.50`, not `$44.5.00`) and labels zero shipping as "Included" on the storefront, in emails and in the back-office order drawer. The Privacy Policy now uses the studio address throughout instead of a personal Gmail in two places.
- **2026-10-02** — **Launch price set to $55.** Every shirt, inventory and Basement, moves from $44 to $55 flat (taxes and shipping included). Applied to all 48 live variants and recorded as data migration `0008_launch_price.sql` so any other environment can repeat it (re-seeding is not an option: `scripts/seed.ts` deletes and reinserts variants, which resets stock). The seed catalog and the admin's new-variant default follow `LAUNCH_PRICE` so nothing drifts back. A test pins both to the launch price.
- **2026-10-02** — **Orders ship to the collected shipping address.** The Stripe webhook had been recording the card's *billing* address as the delivery address, so a gift or a card registered elsewhere would have sent the shirt to the wrong place (pre-existing; no real order had gone through). It now reads the shipping address Checkout collected (both the current `collected_information` shape and the legacy top-level one, since webhook payloads follow the endpoint's API version), falls back to billing only when none exists and logs when it does. **Gift orders are modelled with the buyer as the customer** (their email, their receipt) **and a separate ship-to name** (`orders.ship_to_name`, `0009_ship_to_name.sql`; `OrderCustomer.recipient`, set only when it differs from the buyer) that the order emails and the back-office drawer print above the address instead of the buyer's name. **Deploy order matters:** every order read and write now names the column, so `0009` must be applied to the live project before this code deploys, as with earlier migrations (applied by hand in the Supabase SQL editor).
- **2026-10-27** — **Second dependency security pass.** Four advisories had landed against shipped packages since the September pass: Next.js 15.5.26 → 15.5.28 (critical: unauthenticated remote code execution through the Image Optimization API when SVGs are used, SSG/ISR cache poisoning, a Server Actions denial of service), `sharp` 0.35.4 → 0.35.5 (librsvg CVE), `zod` 4.5.4 → 4.6.7 (memory exhaustion on oversized collections — relevant because every API route validates its body with zod) and `source-map-js` 1.2.1 → 1.2.2. Lockfile-only change: every range in `package.json` already allowed the fixed versions. `npm audit --omit=dev` is clean again; typecheck, 386 tests and the production build pass.
- **2026-10-27** — **Site icon and link preview.** The site had no favicon and no Open Graph/Twitter tags (issue M5 in `docs/issues-2026-09-20.md`), so browser tabs showed a blank page icon and a shared link rendered as bare text. Added Next's file-convention metadata under `app/`: `icon.png` (512 px) and `apple-icon.png` (180 px) — the pink "!" wand glyph lifted from `public/assets/wordmark.png` on `#0D0D0D` — and `opengraph-image.png` (1200×630, the full logo on `#F7F7F5`) with alt text. Next derives `og:title`/`og:description` from the existing metadata and builds the absolute image URL from `VERCEL_PROJECT_PRODUCTION_URL`, so the preview follows the custom domain once it is attached; no change to `app/layout.tsx`. Both images are integer-scaled from the native pixel grid (no resampling), and the PNGs can be replaced in place if the art direction changes.
- **2026-10-02** — **Turned on Stripe Tax nexus monitoring.** The flat price above never actually calculated tax, which is fine only while sales stay under every state's economic nexus threshold — nothing was watching for that. `app/api/checkout/session/route.ts` now sends `automatic_tax: { enabled: true }` and prices each line item `tax_behavior: 'inclusive'`, so Stripe Tax tracks sales-by-state against nexus thresholds and, once a state is registered in the Stripe Tax dashboard, carves that state's tax back out of the existing flat price automatically — buyers see no change either way. Still needs Stripe Tax switched on for the account at dashboard.stripe.com/tax (dashboard step, not code) before this does anything; until then `automatic_tax` is a no-op.
- **2026-10-30** — **Staff copy of every new order.** A paid order emailed only the customer; nobody at SCR!PTS was told, so Heath found out only by opening the back office (or from Stripe's own payment notification, if he has it on). The Stripe webhook now also sends a staff copy the moment it records a new order: the items with size and quantity, the ship-to name and address, the buyer's email and phone, and a link to the back-office orders page, with the reminder to move the order to Making once it is placed with Tapstitch. It goes to `ORDER_NOTIFY_EMAIL` when set, else to the address inside `EMAIL_FROM` (`orders@scripts.studio` in production, which forwards to the studio inbox), so turning it on needs no new environment variable. Same rules as the customer's mail: once per order, never on a Stripe redelivery, awaited, and a failed send is logged rather than failing the order. Fixed wording, not one of the back-office-edited templates (`lib/server/emails/newOrderStaff.ts`; 13 new tests, suite 415).
- **2026-11-06** — **Sales tax goes on top of the $55.** Karl: "we need it to be exclusive right now." With tax priced inclusively, a registered state's tax would have come out of the $55 and shrunk the margin on every shirt sold there. Checkout now prices every line item `tax_behavior: 'exclusive'`: where Stripe Tax has an active registration, the buyer sees $55 plus their state's tax at checkout; everywhere else, and everywhere until the first state is registered, nothing is added and the buyer still pays $55 flat. Shipping stays inside the price. The product page and cart drawer now say "Shipping included · Sales tax added at checkout where it applies" instead of "Taxes and shipping included", and the Purchasing policy says the same in full. Thomas's one-line setting and his test assertion from the Stripe Tax change are the only lines of his touched. Still to do before the first registration: carry the tax amount on the order itself (webhook, `orders` table, emails, back office), since a taxed order's total would otherwise not add up on the page.
- **2026-11-06** — **Orders carry their sales tax.** Follow-up to the exclusive-tax change above: an order recorded only subtotal, shipping and total, so the first order from a registered state would have shown lines of $55, shipping Included and a total of $59.xx with nothing explaining the difference. The Stripe webhook now records what Stripe Tax added (`total_details.amount_tax`) as `orders.tax` (`0012_order_tax.sql`, `numeric(10,2)`, default 0), and the customer confirmation, the shipping notice, the staff copy and the back-office order drawer print a "Sales tax" row between Shipping and Total when it is more than zero; at zero no row appears, which is every order until the first registration. Deploy order is deliberately forgiving: orders are read with `*` and the webhook names the `tax` column only when there is tax to write, so merging before the migration breaks nothing while tax is zero; the migration simply has to be live before Heath registers the first state. `AdminOrder.tax` is optional for the same reason (older rows, stored sample state). Thomas's one touched line is the `total` comment in `lib/admin/types.ts`. 14 new tests (webhook, repository insert and mapping, three emails, drawer render); suite 429.
- **2026-12-27** — **Welcome email goes live behind the Stripe key.** A newsletter signup now gets a welcome email with a single-use, first-order 10% code (`SCRIPTS-XXXX`, 14 days). The code is reserved on the signup row first (`newsletter_signups.welcome_code`, migration `0006_welcome_code.sql`), so a double click or a retried request can never issue two; then it is created in Stripe against one shared `welcome10` coupon (made on first use, so no dashboard setup) and emailed through Resend. Switch-on is just `STRIPE_SECRET_KEY` in Vercel (and `RESEND_API_KEY`, already used for orders): with either missing, signup behaves exactly as before and saves the address. If Stripe or Resend fails after a code is reserved, the code is handed back so the person's next signup tries again; the visitor always sees success. Checkout sets `allow_promotion_codes`, so the code is typed on Stripe's page; orders record what it took off (`orders.discount`, `total_details.amount_discount`) and the confirmation, shipping notice, staff copy and back-office drawer print a "Discount" row before Shipping when it is more than zero. Every welcome email carries an unsubscribe link (`/unsubscribe`, a POST so link scanners cannot trigger it) and `List-Unsubscribe` headers. Still needed for real customers: a verified Resend sender (`EMAIL_FROM`), since the default `onboarding@resend.dev` only delivers to the account owner.
