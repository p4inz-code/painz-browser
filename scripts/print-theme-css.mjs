// Prints the style sheet the live theme engine builds for a theme state (default: the Fracture palette).
// Used by smoke.yml so the screenshots show the real engine's output on a real build, not a hand-written stand-in.
// Usage: node scripts/print-theme-css.mjs [json-state]
import { buildCss } from "../ui/painz/PainzTheme.sys.mjs";
const state = process.argv[2] ? JSON.parse(process.argv[2]) : {};
process.stdout.write(buildCss(state));
