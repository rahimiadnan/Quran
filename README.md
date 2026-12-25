# Penjelajah Corak Al-Quran — Quran Pattern Explorer

An interactive, transparent web app for exploring numerical and structural claims about the Quran: visualise them, verify them with explicit counting rules, and explore Tawafuq alignments as a map of the mushaf. Malay first, with English and Arabic.

- Specification: [docs/SPEC.md](docs/SPEC.md)
- Feasibility spike and results: [spike/SPIKE_REPORT.md](spike/SPIKE_REPORT.md)
- Phase issues: [docs/issues/](docs/issues/)
- Data sources and licences: [DATA_SOURCES.md](DATA_SOURCES.md)

Source documents: `math quran.pdf` (Al-Faqih, JQSR 2024) and `alignment quran tawaquf.pdf` (Hussain, Al-Afkar 2023).

## Development
Requires Node.js 22+.

```
npm run setup        # install dependencies in apps/web
npm run dev          # local dev server
npm run lint
npm test             # Vitest + script tests
npm run check:data   # verify data/checksums.json
npm run build
npm run test:e2e     # Playwright; first run: npx playwright install chromium (in apps/web)
```

Set `PW_CHANNEL=msedge` (or `chrome`) to run Playwright with an installed browser.

## Deployment
CI deploys `apps/web/dist` to Cloudflare Pages on pushes to `main` only when the repository variable `CLOUDFLARE_PAGES_ENABLED` is `true`. Required secrets: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`. Optional variable: `CLOUDFLARE_PAGES_PROJECT` (default `quran-pattern-explorer`).

Non-commercial project.
