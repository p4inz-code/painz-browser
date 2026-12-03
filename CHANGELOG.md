# Changelog

All notable changes are listed here, newest first.

## Unreleased (M0: build pipeline)
- Project plan with all 40 decisions (`PLAN.md`).
- Pinned upstream: Firefox ESR 153.8.0, with its SHA-256.
- `scripts/fetch-source.sh` downloads and verifies the source. `scripts/apply-patches.sh` applies the patch series.
- GitHub Actions workflow: a check job on every push, and a Linux build on demand.
- Starter privacy configuration (`config/`), not yet validated against a real build.
