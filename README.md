# Habesha UAE Hub

Directory of Habesha businesses, jobs and a community lounge in the UAE.

## Publishing (free)
Hosted on Cloudflare Pages, connected to GitHub. Every change uploaded to GitHub
goes live by itself in about a minute.

Cloudflare build settings:
- Framework preset: None
- Build command: `npm run build`
- Build output directory: `dist`
- Environment variable: `NODE_VERSION` = `22`

## Everyday jobs
- Add or edit businesses and jobs: open the site with `#admin` at the end of the
  address, then download `listings.json` and replace `src/data/listings.json` on GitHub.
- QR posters: Admin → a business → QR poster.
- Lounge setup: see `LOUNGE-SETUP.md`.
- Blocked words: `src/data/blockedWords.ts`.
- Your WhatsApp number and site address: `src/config.ts`.

## Run on a computer
`npm install`, then `npm run dev`.
