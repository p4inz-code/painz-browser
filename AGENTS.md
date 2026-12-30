# Working on Painz Browser

**Read [P4INZ_RULES.md](P4INZ_RULES.md) first. It holds all standing rules of the owner (32 of them) and it wins over this file.**

## Fast recon

- The interface prototype runs with `python design/serve.py`, then open http://localhost:5173. There is no build step for it.
- Before any push: `python scripts/validate.py`. It must pass with no errors.
- Try an interface change without a build: `python3 scripts/try-ui.py <installed Painz> <new folder>`. No build or release starts before the owner says go.
- Current state (30 December 2026): the owner tested the 0.1.0-beta.1 draft, which stays unpublished. `docs/BETA1_FINDINGS.md` says which findings are changed in code and which are open, and `docs/PLAN_1_0.md` has the releases to 1.0. New designs wait for the owner's approval in the preview (`scripts/make-next-preview.py`). Sprints 1 to 4 are built on Firefox ESR 153.9, and the Linux build passes the browser tests, the five-person story (`docs/STORY_TEST.md`) and the ten minute capture. Read `docs/ROADMAP.md` for the milestones and `docs/QNA_PLAN_2026-12-04.md` for the decisions, up to 64.
- Read `docs/AGENT_GUIDE.md` first, then the newest `docs/SESSION_HANDOFF_*.md`.
- Held work: publishing any release (the owner presses Publish on the draft) and sync across devices (1.2.0, decision 59). Signing is out (decision 48). The design lock of `docs/DESIGN_LOCK.md` was given on 2026-12-04 (decision 50), and changes since go through the planning rounds of rule 26.
- Hard gate: no public claim without its proof. `design/WORDING.md` lists every claim and what has to be true before it is stated as fact.

## Standing orders from the owner (2026-12-04)

- The owner has given the go for Sprints 2 to 4. Run them one after another until the public beta. Do not stop between milestones to ask for permission or to report. Stop only for a blocker that nothing in `docs/` answers, and ask it in one batch.
- Make no release on the way. Builds, installers and drafts stay as CI artifacts.
- Do not heat the owner's PC or use its memory: builds, captures and tests run on GitHub Actions. Local work is editing files and light checks. Stop local servers when idle.
- Nothing is code signed (decision 48). Do not ask about it again. The beta has an in-app updater: a daily check of Painz's own GitHub releases, a download checked against its SHA-256, and an install only on the person's click (decision 54).
- No spending (decision 46).
- Designs are locked at `design-v1`. Close the gaps in `docs/DESIGN_LOCK.md` as written specs and prototype screens, and record each change.

## Code

- Painz code is new files in `ui/` (copied into the Firefox tree by `scripts/overlay-ui.sh`), small patches in `patches/`, and settings in `config/`. The order of preference is a pref or policy, then a small patch, then new code. Every patch is a cost on every future Firefox update.
- Every patch does one thing, starts with a header that says what and why, applies cleanly to the version in `upstream/VERSION`, and is listed in `patches/series`.
- Shell scripts are bash with `set -euo pipefail`, LF line endings and the executable bit set in git.
- The prototype in `design/prototype/` is plain HTML, CSS and JS with no bundler. It uses no native form controls (no `select`, checkbox, radio, range, colour input, `dialog` or `textarea`), no `border-radius`, no uppercase text and no hardcoded colours outside the token block. Every text pair is at least 4.5:1 and every control border at least 3:1. Focus rings on cut-corner shapes are drawn inside the shape, because `clip-path` hides anything outside it.
- Every user-visible change gets a `CHANGELOG.md` entry.
- Never commit `work/`, build output, keys, tokens, `.env` files or personal files. The official logo in `design/brand/` and `design/prototype/assets/` is the only personal artwork that belongs in the repo.
- Pin and verify everything that is downloaded: the Firefox source, the Tor daemon, uBlock Origin and every GitHub Action.

## Writing

Every word that ships to a user goes through the humanizer rules before it lands: README, CHANGELOG, `docs/`, `design/*.md`, release notes, in-app copy and the website.

That means:

- No em dashes. Use a comma, a full stop, a colon, or brackets.
- No stock AI words: delve, crucial, seamless, robust, leverage, elevate, vibrant, testament, underscore, pivotal, showcase.
- No "not just X, but Y", no forced groups of three, no "it's worth noting", no "let's dive in".
- No bold mini-headings in bullet lists. Write the point as a sentence.
- Plain verbs: "is", "has", "does" instead of "serves as", "boasts", "features".
- Short sentences are fine. Uneven rhythm is fine. Sounding like a person is the goal, not sounding polished.

Honesty rules for a privacy product:

- Say "resists fingerprinting", never "prevents" or "anonymous".
- Never write "military-grade", "unhackable", "100% private" or "stops all tracking".
- Never show a number or a result that was not measured. Design previews may show examples only when they are labelled "Example". See `design/WORDING.md`.
- Errors follow `docs/ERROR_SYSTEM.md`: calm, specific, never an alarm, and "nothing was changed" only when it is true.
- Anything that is only a design target says so ("planned", "design preview") until its proof exists.

`scripts/validate.py` checks the mechanical rules (em dashes, stock words, bold lead-ins in bullets, native controls in the prototype). The rest is on you.

## Planning

Plan work as a Q&A, not a feature list: name the decisions a milestone must support and the evidence behind each one. Write governing rules into `docs/` before code, and keep unanswered questions visible in `docs/QNA_PLAN_2026-12-04.md` instead of guessing. Check Firefox assumptions against the real source (`scripts/fetch-source.sh`) before building on them.

## Builds and CI

- A full Firefox build takes hours. Never start two at once.
- A push to `main` must not cancel a build started by hand or by a tag. The workflow keeps those in a separate concurrency group. Keep it that way.
- A failed build must explain itself: the log is uploaded and the errors are printed in the job.

## Releases

Tag pushes (`vX.Y.Z`) run `.github/workflows/build.yml`, which builds, writes a SHA-256 for every file and creates a **draft** pre-release. The owner publishes it by hand. Until 1.0 every release is marked as a pre-release. Nothing goes to a store, and nothing is posted publicly, without the owner saying so. See `docs/RELEASING.md`.
