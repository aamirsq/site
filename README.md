# Earendel — Games, Code & Constellation Portfolio

Named after **WHL0137-LS ("Earendel")**—the farthest individual star ever observed—this installable Progressive Web App (PWA) automatically showcases public GitHub **games**, **projects**, **tools**, and **curated documents** for **`@aamirsq`** with zero hard-coded repository lists and zero API tokens required.

It is ready for **GitHub Pages**, **Android home-screen installation** (manifest + maskable icon + offline service worker), and **desktop/iOS browsers**.

---

## Key Features

- **Project Runway Showcase:** Perspective-aligned horizontal queue with arrow/keyboard navigation, synced detail rail, and browser-saved **Review List**.
- **Board, Orbit & List Views:** Switch between a 3-column Board (`Games`, `Projects`, `Tools`), an interactive orbital Constellation map, and a compact sortable table.
- **Automatic Live GitHub Sync:** Fetches public repositories from `https://api.github.com/users/aamirsq/repos` (editable in `src/config/site.ts`).
- **Android & iOS Installable PWA:** Includes Web App Manifest, separate `any` and padded `maskable` PNG icons, Apple touch icon, offline Workbox caching, and an in-app **Install App** button.
- **Verified QR Code Sharing:** Generates downloadable PNG/SVG QR codes solely for valid HTTPS production URLs.

---

## Customize Your Portfolio

Open **`src/config/site.ts`** — all personal settings live in one file:

| Field | Current value |
| --- | --- |
| `siteTitle` | `'Earendel'` |
| `ownerName` | `'Aamir Q. · Earendel Lab'` |
| `githubUsername` | `'aamirsq'` |
| `websiteRepo` | `'earendel-portfolio'` (update to match your GitHub repo name) |
| `featuredRepo` | `'Gamz'` |
| `categoryOverrides` | Maps `gamz`, `gamz-golf`, `media-crawl-toolkit`, `rea`, `collectives` |
| `documents` | Allowlisted READMEs (`Gamz/README.md`, `Gamz-Golf/README.md`) |

Also update `<title>` and meta tags in `index.html` if you rename the brand.

---

## Deploy Online via GitHub Pages

1. Push this repository to `https://github.com/aamirsq/earendel-portfolio` (or rename the repo and update `websiteRepo` in `src/config/site.ts`).
2. On GitHub, open **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
3. Wait for the **Deploy Earendel to GitHub Pages** workflow to finish.
4. Your live site will be available at `https://aamirsq.github.io/earendel-portfolio/` (or `https://aamirsq.github.io/` if named `aamirsq.github.io`).

---

## Local Development & Tests

```bash
npm install
npx tsx --test src/utils/portfolio.test.ts
npm run lint
npm run build
npm run dev
```

---

## Android Compatibility & Offline Caching

- Manifest declares `display: "standalone"`, `orientation: "portrait-primary"`, `theme_color: "#090B10"`, and full-resolution `192×192`, `512×512`, and padded `512×512` maskable PNG icons.
- Workbox caches app assets, Google Fonts, and recent GitHub API responses (`NetworkFirst`) so the app remains usable offline after first visit.
- On Android Chrome, tap **Install App** in the utility bar or Share section (or use Chrome menu → **Install app / Add to Home screen**).
