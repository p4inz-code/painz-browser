# Roadmap

The full reasoning is in [PLAN.md](PLAN.md). This is the short list.

## M0 — Build pipeline (in progress)
- [x] Pin the upstream Firefox ESR source (`upstream/VERSION`, `upstream/SHA256`)
- [x] Fetch-and-verify and apply-patches scripts
- [x] GitHub Actions: check job on every push, Linux build on demand
- [ ] First green Linux build on GitHub Actions
- [ ] Windows build job
- [ ] macOS build job
- [ ] Verify `SHA256SUMS.asc` with Mozilla's release key

## M1 — Rebrand, debloat, privacy prefs
- [ ] Painz branding (no Firefox names or logos)
- [ ] Remove telemetry, studies, Pocket, sponsored content, remote new tab
- [ ] Starter privacy configuration checked in `about:policies` / `about:config`
- [ ] uBlock Origin bundled, pinned by hash
- [ ] Search engine list with the hidden Onion group
- [ ] Local start page
- [ ] Leak tests in CI

## M2 — UI
- [ ] Vertical tabs, workspaces, split view, classic horizontal tabs
- [ ] Theme engine (light / dark / auto / user themes)
- [ ] axe checks in CI, manual NVDA and Narrator pass

## M3 — Tor window
- [ ] Bundled Tor daemon (pinned, hashed)
- [ ] "New Tor window", Onion-Location, `.onion`, circuit panel, New Identity
- [ ] No DNS or WebRTC leaks outside the circuit

## M4 — Beta
- [ ] Updater on GitHub Releases
- [ ] Installer and first-run wizard
- [ ] Microsoft Store listing
- [ ] Website on GitHub Pages

## Later
- Self-hosted end-to-end encrypted sync
- Local-only AI features
- Signing for macOS and Linux if donations pay for it

## Not planned
- Mobile (Android or iOS)
- Ads, sponsored content, telemetry
