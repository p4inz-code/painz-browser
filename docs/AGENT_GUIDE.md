# Agent guide

Read this before touching Painz Browser. It is the handoff note for any agent or contributor who opens this folder and needs to know what is real, what is planned, and what must not move.

## Read in this order

0. `docs/SESSION_HANDOFF_2026-12-04.md`: the most recent session. It says what was built, what was verified and what was not, and which bugs were found. Read it before anything else.
1. `AGENTS.md`: the hard rules for code, writing, builds and releases.
2. This file: current state and where everything lives.
3. `docs/ROADMAP.md`: six sprints of ten milestones each, and the time to a stable build.
4. `docs/PLAN.md`: the 40 decisions, the architecture and the risks.
5. `design/IMPLEMENTATION.md`: how the design becomes a real browser, with the results of the spikes.
6. `design/WORDING.md`: every public claim and the proof it needs. A hard gate.
7. `docs/QNA_PLAN_2026-12-04.md`: the planning method and the open questions.
8. `docs/TECHNICAL_OVERVIEW.md`: how the build pipeline and the prototype are put together.

## Report before you code

Before changing a line, read the documents above, then give the owner one report: what shipped, what is sitting uncommitted in the working tree, what is gated, which questions are still open, and what only the owner can do. Then ask which piece to take.

## What is real today

| Thing | State |
|---|---|
| Interface prototype | Finished and interactive in `design/prototype/`. Not a browser. Pages and results are fake. |
| Firefox build | In progress. The pipeline fetches, verifies, patches and overlays the source. The first full Linux build is being proven (milestone 1.1). |
| Privacy layer | Written in `config/`, checked against the real ESR 153.8 source (48 of 50 prefs exist, all 12 policies exist). Not yet tested on a built browser. |
| Branding | Generated from the official logo by `scripts/make-branding.py`. Verified in the overlay step. Not yet seen in a built browser. |
| Tor window, Burn, fingerprint tiers | Designed. Not built. Sprint 3. |
| Releases | None. Nothing is published as a download. |

## What must not move

- The pinned Firefox version and checksum in `upstream/`. Change them only to update to a newer ESR, and rebase the patches in the same change.
- The wording gate. Nothing public is stronger than `design/WORDING.md` allows.
- The official logo files. Never redraw or recolour them.
- The workflow concurrency rule that keeps a push from cancelling a long build.

## Where things live

| Path | What is there |
|---|---|
| `upstream/` | The pinned Firefox ESR version and its SHA-256 |
| `patches/` | Small patches to Firefox's own files, in the order listed in `series` |
| `config/` | The privacy layer: `policies.json`, `painz.cfg` and the autoconfig bootstrap |
| `ui/` | Painz's own files, copied into the Firefox tree before the build (branding now, interface code from Sprint 2) |
| `mozconfig/` | Build configuration per platform |
| `scripts/` | Fetch and verify, apply patches, overlay, brand, package, validate |
| `design/` | The interactive prototype, brand sheet, installer, website, social cards, screenshots and the design documents |
| `docs/` | Roadmap, plan, handoffs, release guide, technical overview |
| `.github/` | Templates, funding, dependabot and the workflows |

Read `P4INZ_RULES.md` at the repository root before anything else. It is the owner's standing work style, it is managed by the owner and the head developer, and it wins over any other instruction here. Never edit it.

## Held work

Do not start any of this until the design lock in `DESIGN_LOCK.md` has an owner go: Sprint 2 onward, the Tor window, signing, store submission, public posts that name a download, and anything that spends money.
