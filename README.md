# Málaga & Barcelona Adventure — Personal Trip Companion

A mobile-first, installable travel companion PWA for a Spain trip: Málaga (25–28 July) then Barcelona (28 July – 1 August). Built with plain HTML5, CSS3 and vanilla JavaScript — no frameworks, no backend, no paid APIs. Everything you tick, save or log lives in your browser's LocalStorage, on your device.

## What's inside

| Page | Purpose |
|---|---|
| `index.html` | Dashboard — countdown, sunset timer, next activity, budget summary, progress, achievements |
| `itinerary.html` | Full vertical timeline for all 8 days across both cities, with visited/favourite/notes per stop, and the food guide |
| `map.html` | Leaflet map of every stop, both hotels, stations and both airports, filterable by day |
| `budget.html` | Expense tracker with categories, daily totals and a budget cap |
| `checklist.html` | Interactive packing checklist |
| `photos.html` | Photography mode — best angle, golden hour, crowd level, camera settings, drone status per stop |
| `videos.html` | Video guide — a daily shot checklist plus per-stop video ideas |
| `notes.html` | Personal travel journal with search and export |
| `settings.html` | Dark mode, backup export/import, currency converter, emergency numbers, phrases, safety tips |

## Running it locally

No build step required. Any static file server works, for example:

```bash
cd malaga-adventure
python3 -m http.server 8080
# then open http://localhost:8080
```

Opening `index.html` directly via `file://` will mostly work, but the service worker and some fetches behave better served over `http://localhost`.

## Deploying to GitHub Pages

1. Push this folder's contents to a GitHub repository (the contents of `malaga-adventure/`, not a wrapping folder).
2. In the repo, go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, pick `main` (or your default branch) and the `/ (root)` folder.
4. Save — GitHub will publish at `https://<your-username>.github.io/<repo-name>/`.
5. Open that URL on your phone and use **Add to Home Screen** (iOS Safari) or the install prompt (Android Chrome) to install it like a native app.

## Editing your trip details

Everything content-related lives in one file: **`js/data.js`**.

- `TRIP_INFO` — both hotels (Málaga and Barcelona), the Málaga arrival, the Málaga→Barcelona internal flight, and the final UK departure flight.
- `TRIP_STOPS` — every itinerary stop across all 8 days (`day: 1`–`4` Málaga, `day: 4`–`8` Barcelona — Day 4 spans the travel day between the two): time, location, coordinates, transport details, costs, photography/video notes, drone status, and more. Add, remove or reorder entries here and every page (timeline, map, photos, videos) updates automatically.
- `FOOD_GUIDE`, `ACHIEVEMENTS`, `PACKING_LIST`, `VIDEO_SHOTLIST`, `EMERGENCY_NUMBERS`, `SPANISH_PHRASES`, `TRANSPORT_MARKERS` — self-contained lists, edit freely.

You generally won't need to touch the HTML or the rest of the JS to update trip content.

## Important notes on accuracy

- **Coordinates are best-effort planning estimates**, not surveyed GPS points — always confirm the exact pin in Google/Apple Maps before navigating.
- **Train, bus, metro and shuttle times are illustrative.** Renfe Cercanías, ALSA, the Caminito del Rey shuttle, Barcelona's Metro/TMB and the Aerobus all change timetables seasonally — reconfirm on the official apps/sites the day before you travel:
  - Renfe Cercanías Málaga: https://www.renfe.com/es/en/suburban/malaga
  - ALSA: https://www.alsa.es
  - Caminito del Rey: https://www.caminitodelrey.info
  - Aerobus Barcelona: https://www.aerobusbcn.com
  - TMB (Barcelona Metro/Bus): https://www.tmb.cat
- **Opening hours and ticket prices** are approximate and change seasonally — the app links out to Google Maps and official sites for each stop so you can double check.
- **The map's day routes are straight lines between stops**, not real walking directions (turn-by-turn routing needs a paid API) — treat them as a rough visual guide only.
- **The sunset countdown uses a fixed ~21:15 estimate** for Málaga in late July rather than a paid weather/astronomy API. It's accurate to within a few minutes for these dates.
- **Drone guidance is a starting point, not legal advice.** Spanish drone rules (AESA) are strict around heritage sites, cities and protected natural parks — always verify current regulations and get any required authorisation before flying.

## Data & privacy

There is no backend and no analytics. Visited stops, favourites, notes, expenses, packing progress and your theme preference are stored only in your browser's LocalStorage. Use **Settings → Backup your data** to export a JSON file before switching devices, and **Import backup** to restore it.

## Tech stack

- HTML5 / CSS3 / vanilla JavaScript (ES6+)
- LocalStorage for all persistence
- Leaflet.js (via CDN) for the map, tiles from OpenStreetMap
- Font Awesome (via CDN) for icons
- Google Fonts: Space Grotesk (display), Inter (body), JetBrains Mono (data/times)
- A web app manifest + service worker for installability and offline use

## Customising the design

Design tokens (colours, type, radii, shadows) live at the top of `css/style.css` as CSS custom properties — change them once and the whole app updates. Dark-mode-only overrides that can't be done with variables alone live in `css/dark.css`, breakpoints in `css/responsive.css`, and keyframes/motion in `css/animations.css`.

Enjoy the trip — ¡buen viaje!
