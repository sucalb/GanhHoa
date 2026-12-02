# Gánh Hoa – Design

World: **Bưu thiếp Hà Nội** (seed:1fad2b1fed79ec4c). Every order is a postcard; the arrangement is the stamp.

## Tokens
- Ink colours (two only): ultramarine `#1d3aa8` (fields, headings, frames), vermilion `#cf3816` (prices/denominations, primary buttons, postmarks, active state).
- Paper `#ffffff`, text `#12152b`, muted `#474b6b`, tint `#e8ecfa`, rule `rgba(29,58,168,.2)`.
- Airmail edge: repeating -45deg red/white/blue/white stripes (header bottom, footer top, postcards).
- Type: Barlow Condensed 700–800 uppercase (display, denominations), Be Vietnam Pro 400–700 (text), Patrick Hand (card message only).
- Radius 2px; buttons 48px tall; one primary (vermilion fill) and one secondary (ultramarine outline).
- Motion: ease-out `cubic-bezier(.23,1,.32,1)`; press scale .97/160ms; hover only under `(hover:hover) and (pointer:fine)`; one hero entrance; no scroll reveals; reduced motion turns all off.

## Components
- `.stamp` perforated frame (radial-gradient holes, 16px pitch) + `.stamp__face` code/denomination.
- Postmark PNGs (`assets/img/dau-*.png`, from PSD) and CSS postmark circles for delivery slots.
- `.postcard` checkout: message side (ruled, handwriting) | address side with stamp box.
- `.added` non-modal add-to-cart panel; `.band` blue page header; `.sheet` stamp sheet with dashed perforation rules.
