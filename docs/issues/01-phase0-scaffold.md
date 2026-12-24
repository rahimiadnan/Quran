# Phase 0 — Scaffold

## Tasks
- Folders: `apps/web`, `data/raw` (git-ignored), `data/build`, `scripts`, `docs`, `locales/ms`, `locales/en`, `locales/ar`.
- React + Vite + TypeScript + Tailwind; design tokens from `docs/SPEC.md` §11 in the Tailwind config.
- i18next with `ms` as the default; switching to `ar` sets `dir="rtl"` on `<html>`.
- GitHub Actions: lint → test → data checksum check → deploy to Cloudflare Pages. Use repository secrets for Cloudflare credentials; never commit tokens.

## Acceptance criteria
- CI passes on a pull request.
- A placeholder page in Malay is deployed to Cloudflare Pages.
- Switching to Arabic flips the layout to RTL (Playwright test).
