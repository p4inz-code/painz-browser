---
name: painz-claims-audit
description: Audit every public sentence about Painz Browser (README, website, social cards, release notes) against design/WORDING.md before it ships. Use before any post, release or website change.
---

# Painz claims audit

Painz is a privacy product, so a claim that says more than can be shown is a defect.

## Steps

1. List every claim in the text under review: privacy, security, accessibility, anonymity, speed, compatibility, and every "no" (no telemetry, no tracking, no accounts).
2. Look each one up in `design/WORDING.md`. If it is not there, add a row before going on.
3. Check its status. Only "True now" claims may be stated as fact. "Design target" claims must say planned, in development or design preview.
4. Check the banned words: military-grade, unhackable, 100% private, 100% anonymous, bulletproof, completely secure, stops all tracking. Use "resists fingerprinting", never "prevents".
5. Check the rules in `AGENTS.md` (no em dashes, no stock words, no bold lead-ins in lists) with `python scripts/validate.py`.
6. Check there is no download link or install instruction while no release exists, and that anything public says "design preview" or "pre-release".
7. Report: each claim, its status, what to change. Do not publish.
