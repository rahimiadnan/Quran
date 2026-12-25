# Changelog

## Unreleased
### Deployment
- Cloudflare Pages Git integration deploys `main` to https://quran-pattern-explorer.pages.dev/. Removed the unused token-based deploy job from CI.

### Phase 0 — Scaffold (#1)
- `apps/web`: React + Vite + TypeScript + Tailwind v4 (design tokens in `src/index.css` `@theme`).
- i18next with Bahasa Melayu default, English and Arabic; Arabic sets `dir="rtl"`; choice persists in `localStorage`. Strings live in `locales/{ms,en,ar}/common.json`.
- Malay placeholder home page with the three entry points (Sahkan, Peta, Tanya) marked "Akan datang".
- Data integrity check `scripts/check-checksums.mjs` with manifest `data/checksums.json` (empty until Phase 1).
- Tests: Vitest (i18n default, locale key parity, RTL switch), `node --test` for the checksum script, Playwright (RTL switch + reload, 360 px layout).
- GitHub Actions CI: lint → unit tests → data check → build → Playwright. Cloudflare Pages deploy job is gated on the `CLOUDFLARE_PAGES_ENABLED` repository variable and uses `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` secrets.
- npm workspaces not used; root `package.json` forwards scripts to `apps/web`.

### Planning
- Feasibility spike (`spike/`): morphology counts, Madani layout x-coordinates from QCF fonts, Tawafuq chance baseline, claim checks.
- Specification (`docs/SPEC.md`), Copilot instructions (`.github/copilot-instructions.md`) and phase issues (`docs/issues/`).
