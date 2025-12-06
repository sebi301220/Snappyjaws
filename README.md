# Tap to Speak — Assistive PWA (v2.3 — smaller tiles)

**Changes:**
- Further **smaller tiles**: portrait min-height **16vh**, landscape **12vh**, icons reduced, labels slightly smaller.
- Keeps robust voice handling (Samantha on iOS / Google US English elsewhere), retry logic, and Refresh Voices button.
- Portrait still guarantees **Yes / No / I don't know** in one row; landscape shows all tiles.

## Customize quickly
- To resize tiles more: edit `min-height` for `.tile` in `style.css` (portrait + landscape media query).
- To tweak label sizes: edit `.tile .label` font-size.
- Colors per tile: set `style="--tile-color:#HEX"` on each `<button class="tile">` in `index.html`.
