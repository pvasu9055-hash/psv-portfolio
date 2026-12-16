# vasutech.online — Penkey Sri Vasu

Personal portfolio, V3 "Vasu's Workshop": an original, mid-century theatrical-cartoon take on an engineering portfolio. It is a pre-rendered, framework-free static site with hand-built inline-SVG artwork and a grounded portfolio assistant (`/api/chat`, Vercel function).

* Content lives in `data/portfolio.js`; artwork in `scripts/art.mjs` (one function draws the character everywhere). `npm run generate` renders `index.html`, `sitemap.xml` and `robots.txt`.
* `npm run dev` previews locally on port 4317 with production headers.
* `npm test` runs the unit, content and AI regression tests; `npm run qa` runs real-browser checks; `npm run perf` and `npm run perf:motion` measure load and animation cost; `npm run og` re-renders the link-preview image from the artwork.
* Add `?view=recruiter` to any link to open the clean, animation-free recruiter mode.

Architecture, animation approach, security model, measurements, required environment variables and known limitations: [docs/ENGINEERING.md](docs/ENGINEERING.md).
