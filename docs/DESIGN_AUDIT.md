# Design audit

`python scripts/design-audit.py` reads the prototype and its copy and reports habits that make a screen look generated. Errors fail CI. Warnings are for a person to look at.

The point is not to chase a style. It is to catch the shortcuts that make every product look the same, so each choice in Painz is a decision.

## Errors

- Gradient text, frosted glass (`backdrop-filter`), stock decorative keyframes (float, pulse, glow, shimmer, drift, bounce), and any `border-radius` above zero.
- Default generated-page fonts (Inter, Roboto, Space Grotesk, Poppins, Montserrat), no bundled font at all, and font weights that are not bundled, which the browser would fake.
- Uppercase text, emoji in page text, and six or more equal feature cards on the website.
- Three short sentences or phrases in a row, stock words, and em dashes in any page or design document.
- Invented statistics ("12,000 users") and social proof that does not exist ("trusted by").

## Warnings

- Infinite animations (a scan in progress is allowed), large glow shadows, many large radial gradients.
- More than three font families, more than 14 font sizes, wide letter spacing.
- A giant single number in a card, and an FAQ accordion on the website.

## Type system

IBM Plex Sans for the interface and IBM Plex Mono for code, keys and numbers in columns. Sizes are 12, 13, 14, 16, 20, 24, 32 and 44 px for text, with larger sizes only for logos. Weights are 400, 500 and 600. Numbers that line up use tabular figures.

## What the script cannot judge

Layout rhythm, whether a screen has a clear first thing to read, and whether the copy sounds like a person. Those need eyes. Read each changed screen aloud once and ask what it would look like with the logo covered.
