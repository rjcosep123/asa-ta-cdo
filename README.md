# Asa Ta? ☕ — Coffee shops in Cagayan de Oro

A **mobile-first, responsive web app** that answers *"asa ta?"* (Bisaya for "where to?") —
no cluttered Google Maps search, just coffee shops near you in **Cagayan de Oro** (more cities later).

## Features

- 🗺️ **Map + list views** — MapLibre GL map with a keyless Esri street basemap,
  optional Esri satellite imagery, and terrain-backed **2D / 3D** controls. The same
  GL engine family that @rnmapbox/maps wraps for React Native, in its web form, powers
  café pins and the mobile bottom nav
  (List · Map · Saved · Near me), on desktop the list and map sit side by side.
- 📋 **Menu & prices on every café page** — tap a café to see its full menu with ₱ prices,
  hours, amenities (Wi-Fi, power, parking…), and "must-try" picks.
- 💸 **"Pang-budget nako" calculator** — tap **+** on the items you want and the app totals
  your order and tells you how much cash to bring (rounded up to the nearest ₱50).
  This is the student-friendly killer feature.
- 🧭 **In-app navigation (Move It-style)** — tap *Directions* and Asa Ta goes
  fullscreen map: you are a heading arrow moving along a solid blue route line
  (white casing, gray traveled portion) toward a pulsing destination pin, camera
  following you (drag to look around, Recenter to resume). Only slim glass HUD
  remains — next-turn banner on top, destination + remaining km/min + Steps/End
  at the bottom; the full step list is one tap away, never a popup card.
  Routing is OSRM (free, no API key); without location permission you get a
  labeled preview route from the map center.
- ⚖️ **Decision helpers (what generic maps don't do)** — a dark “Asa ta karon?” hero with
  **vibe intent tiles** (Study Session, Budget Meryenda, Milk Tea Run, Full Meal, Late
  Night, Chill & View — each showing live “open now” counts), a **Surprise Me** random
  pick from open places, a **Max ₱ budget** filter, one-tap **navigate buttons on every
  card**, a **barkada shortlist** (Save places → Compare them side-by-side with the best
  rating/cheapest highlighted → Share a `?places=` link the group opens in Asa Ta).
- 🔍 **Search & filters** — search by café/area/drink; filter chips: Open now, Study-friendly,
  Budget < ₱150, Milk Tea, Restaurants, Wi-Fi & power, Nice view, Open late, Saved (stored on-device).
- ☕ **320 places in CDO** — cafés, milk tea shops, and restaurants. 12 curated pages have
  full Asa Ta menus; 308 more were discovered via Google Maps (`js/google-cafes.js` +
  `js/google-places.js`: coffee, milk tea, and restaurant searches, incl. Chingkeetea
  branches, Cafe Katunga, and CASA GRANDE CAFE RESTO) plus OpenStreetMap and
  neighborhood searches (`js/google-more.js`) for places Google's rankings bury
  (XP Cafe, The Burrow, FrontHouse Coffee…), with exact pins and ratings where available.
  Filter chips include **Milk Tea** and **Restaurants**. Google is a *backstage* data
  source for the app owner only — **users never get sent to Google Maps**;
  discovered places show "Menu coming soon" until their menu is added (see owner workflow below).
- ↗ **Share a place** — sends an Asa Ta deep link (`?cafe=<id>`) that opens that café
  right back inside the app.
- 📍 **Near me** — device geolocation sorts cafés by distance.
- 🕒 **Open-now status** computed from each café's weekly hours.

No backend, no build step, no API keys. Deploys anywhere static files work.

## Design — iOS style

Restyled after Apple's Human Interface Guidelines, following Emil Kowalski's
**apple-design** skill (ui-skills.com): system font with size-specific tracking,
translucent blurred chrome (`backdrop-filter`), grouped lists, spring motion
(`cubic-bezier(.32,.72,0,1)`), press feedback on pointer-down, a **drag-to-dismiss
sheet** with 1:1 tracking, rubber-banding and momentum projection, plus
`prefers-reduced-motion` / `prefers-reduced-transparency` support.
The floating tab bar recreates the **Glass Dock** pattern and the map pins, anchored
preview card, spring reveal, and reversible map controls adapt interaction patterns
catalogued by **21ar/open-ui** and the **MarkerLabel** pattern from 21st.dev
community components — reimplemented in this
vanilla stack (21st's React/shadcn installs require a 21st API key and a React +
Tailwind migration, which this no-build app deliberately avoids).
Icons are inline SF-style stroke SVGs (`icon()` in `js/app.js`) — no emoji glyphs.
Map: Esri World Street Map is the default street canvas; satellite imagery and
terrain are available from the floating map controls. Brown teardrop pins = cafés with a full
Asa Ta menu, blue = newly listed. Tap a pin for a floating preview first, then
open the full place sheet without losing your map context.

## Run it

Option A — just open `index.html` in a browser (map tiles/CDN need internet).

Option B — any local server (recommended):

```bash
npx serve .          # or:  python -m http.server 8000
```

Then open the URL it prints (e.g. http://localhost:3000).

## Deploy free

- **Netlify Drop**: drag this folder onto <https://app.netlify.com/drop>
- **GitHub Pages**: push the folder to a repo → Settings → Pages → deploy from `main`
- **Vercel**: `npx vercel` in this folder

## Edit the café data (the important part)

Curated cafés (with menus) live in **`js/data.js`**; cafés discovered via a Google Maps
"coffee shops in Cagayan de Oro" search live in **`js/google-cafes.js`** as compact rows:
`[name, lat, lng, googleRating, googleReviews, address, openText]` (harvested 27 Dec 2026 —
exact pins/ratings from Google). **js/data.js** has beginner-friendly comments at the top.

### Owner workflow: adding a menu to a discovered café

Google Maps is only for *you* (the app owner) researching cafés — users stay in Asa Ta.

1. Search the café on Google Maps yourself; note its menu items/prices (photos of the menu work too).
2. In **`js/data.js`**, copy any café block and fill it in with the café's exact
   name/address/lat/lng (from its row in `google-cafes.js`) plus the `menu` you collected.
3. Refresh — the app de-dupes by name, so the bare "discovered" listing disappears and
   your full menu page takes its place. No other code changes needed.

- **Add a café**: copy any block in `window.CAFES`, change the values.
  `lat`/`lng`: right-click the spot in Google Maps and copy the coordinates.
  (Included pins are approximate by street/area — verify each café's exact pin.)
- **Menu/prices**: edit the `menu` arrays per café. Prices shipped here are starter/sample
  values — confirm real prices with each café before promoting the app.
- **Hours**: `everyday(8, 21)` = daily 8 AM–10 PM · `week([9,22],[9,23],[9,22])` = Mon–Thu/Fri–Sat/Sun ·
  `[0,0]` = closed that day · close `25` = 1 AM.
- **Add a city later**: add an entry to `window.CITIES` and set the café's `city` to its `id`.
  (Full city-switcher UI is a roadmap item — no cafés outside CDO are listed yet.)

## Project structure

```
index.html          UI shell: header, search/filters, list, map, bottom nav, detail sheet
css/styles.css      Mobile-first styles (breakpoint at 900px for list+map side-by-side)
js/data.js          ← curated cafés with menus + city data (edit me to add cafés)
js/google-cafes.js  ← 74 cafés harvested from Google Maps listings
js/google-places.js ← +98 milk tea shops, cafés & restos from Google Maps (with category)
js/google-more.js   ← +136 unranked places from OpenStreetMap + neighborhood searches
js/app.js           Map, list, filters, detail sheet, budget calculator, routing, geolocation
manifest.webmanifest / icon.svg   PWA install metadata
```

## Roadmap / next steps

1. **Verify data**: exact pins, real menus/prices, photos per café (replace Unsplash stock).
2. **Claim-a-café flow**: cafe owners update their own menu/hours (needs a small backend — e.g. Firebase/Supabase).
3. **City switcher** + more cities (Davao, Cebu, Manila…).
4. **Shareable itinerary**: send a barkada a link with a café + pang-budget total.
5. Offline/PWA caching, reviews & "been there" check-ins.

---
Asa ta karon? ☕ — Cagayan de Oro first, the Philippines next.
