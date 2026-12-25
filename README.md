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

### Data (Python 3.10+, `gh` CLI authenticated)
```
npm run data:fetch   # download pinned sources into data/raw and verify SHA-256
npm run data:build   # rebuild data/build and re-record checksums (only after an intentional change)
npm run test:data    # acceptance tests over data/build
```

## Deployment
Live site: https://quran-pattern-explorer.pages.dev/

Cloudflare Pages is connected to this GitHub repository and deploys every push to `main` automatically (no API token in GitHub). Build settings in Cloudflare:

- Build command: `npm ci --prefix apps/web && npm run build`
- Output directory: `apps/web/dist`

GitHub Actions (`.github/workflows/ci.yml`) only runs lint, tests, the data check and the build.

Non-commercial project.
