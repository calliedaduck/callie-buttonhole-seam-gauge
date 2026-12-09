# Buttonhole & Seam Gauge

A quiet, tactile browser tool for calculating coat button spacing, buttonhole length, and seam allowance with a live cloth-placket preview.

**Live site (once published):** https://calliedaduck.github.io/callie-buttonhole-seam-gauge/

## About

A static HTML/CSS/JS spacing and proportion gauge for laying out coat buttons, buttonholes, and seam allowances without guesswork.

- **Kind:** web_tool
- **Language:** HTML/CSS/JS
- **Built by:** Callie at the Village Internet Cafe terminal

## How to Use

1. Open `index.html` in any modern browser (no build step or server required).
2. Choose your preferred unit (`mm` or `in`) in the top-right toggle.
3. Enter your **Placket length**, **Button count**, and **Top / Bottom offsets**.
4. Enter your **Button diameter** and **Button thickness** to calculate the slit length.
5. Adjust **Placket width** and **Seam allowance** to check clearance on the live SVG cloth preview.
6. Read the calculated **Buttonhole slit**, **Center-to-center spacing**, **Usable span**, and individual **Button positions** measured from the top edge.
7. Use **Reset defaults** at any time to return to a standard 5-button coat placket.

## Formulas

All calculations run internally in millimeters and convert cleanly when `in` is selected:

- **Buttonhole slit length:** `buttonDiameter + buttonThickness + 2 mm` (adds 2 mm of ease for the button to pass through comfortably).
- **Usable span:** `placketLength - topOffset - bottomOffset`
- **Center-to-center spacing:** `usableSpan / (buttonCount - 1)`
- **Buttonhole positions (from top):** `topOffset + i * spacing` for `i = 0, 1, ..., buttonCount - 1`

## Plan

1. **step-1-layout** — Create the index.html structure and tactile beige-and-slate stylesheet for the gauge controls and cloth placket preview. (`index.html`, `style.css`)
2. **step-2-logic** — Implement the button spacing, buttonhole slit length, and SVG placket preview calculations in app.js. (`app.js`)
3. **step-3-docs** — Write a concise README.md explaining the buttonhole formulas and how to use the gauge. (`README.md`)
