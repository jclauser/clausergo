# ClauserGo design rules

ClauserGo has two looks ("skins"). The look is picked in **Settings › Style** and saved per phone (`S.skin`). New installs use **Scrapbook**.

| Skin | Key | Where its rules live |
|---|---|---|
| Scrapbook (default) | `scrap` | `index.html`, the `/* ===== SKIN: Scrapbook` block near the end of `<style>`. Every rule there starts with `:root[data-skin=scrap]` |
| Ocean (original) | `ocean` | the base styles at the top of `<style>` (Scrapbook overrides them) |

`applyTheme()` sets `<html data-skin="…">` and the phone status-bar colour from the `SKINS` table in the script.

## Scrapbook

- **Idea:** a trip scrapbook. Kraft-paper background, paper cards with a slight tilt, strips of tape, polaroid trip photos, red label tags.
- **Type:** Caveat (handwriting) for headings, screen titles, tab labels, form labels, big buttons and countdowns. Work Sans for everything else.
  **Rule:** data you read in a hurry (times, gates, seats, confirmation numbers, phone numbers, addresses) never uses handwriting.
- **Colours** (light / dark):
  - kraft background `#E6D6B8` / `#1E1A15`
  - paper `#FFFDF6` / `#2B251E`
  - ink `#2B2620` / `#F1E8D8`
  - red (actions, tags, today) `#C8283C` / `#E2566B`
  - blue ink (links, labels) `#1B5E9E` / `#86B8EA`
  - green (done) `#2F7A48` / `#6CC08A`
  - tape `rgba(246,226,150,.85)`
  - Trip-type colours (`.t-cruise` and the others) still colour trip photos, icons and the new-trip tiles.
- **Shapes:**
  - Cards: 4px corners, no border, soft brown shadow.
  - Buttons: pill with a 2px ink outline. Main action is red with a 3px ink offset shadow.
  - Fields: 2px ink outline with 8px corners.
  - Bottom tabs: a full-width paper strip, with the current tab in red and underlined.

## Switching the default to Sage & Terracotta later

The Sage & Terracotta mockups (Jet Set layout) are on the design canvas, page "Finalists: every screen".

1. Add a `/* ===== SKIN: Sage */` block where every rule starts with `:root[data-skin=sage]`. Use the Scrapbook block as the checklist of what to override.
   - Sage colours: cream `#F6F2EA`, ink `#2D2A26`, sage `#4F6F52`, deep sage `#3B553E`, terracotta `#B5562F`, mustard `#E9C46A`, sand `#EBE2CF`, mint `#DCE7DB`.
2. Add `sage:{name:'Sage & Terracotta',bar:[light,dark]}` to `SKINS`.
3. Change the fallback in `applyTheme()` (`'scrap'`) and in the Settings Style picker to `'sage'` if it should become the default.
4. Bump `CACHE` in `sw.js`.
