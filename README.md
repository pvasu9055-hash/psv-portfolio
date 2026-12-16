# vasutech.online — Penkey Sri Vasu

Personal portfolio: a pre-rendered, framework-free static site with a grounded portfolio assistant (`/api/chat`, Vercel function).

* Content lives in `data/portfolio.js`; `npm run generate` renders `index.html`, `sitemap.xml` and `robots.txt`.
* `npm run dev` previews locally on port 4317 with production headers.
* `npm test` runs the unit and AI regression tests; `npm run qa` runs real-browser checks.

Architecture, security model, measurements, required environment variables and known limitations: [docs/ENGINEERING.md](docs/ENGINEERING.md).
