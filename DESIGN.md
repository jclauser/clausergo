# ClauserGo design rules

ClauserGo has three looks ("skins"). The look is picked in **Settings › Style** and saved per phone (`S.skin`). New installs use **Scrapbook**.

| Skin | Key | Where its rules live |
|---|---|---|
| Scrapbook (default) | `scrap` | `index.html`, the `/* ===== SKIN: Scrapbook` block near the end of `<style>`. Every rule there starts with `:root[data-skin=scrap]` |
| Sage & Terracotta | `sage` | the `/* ===== SKIN: Sage` block after Scrapbook |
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

## Sage & Terracotta

- **Idea:** the "Jet Set" layout from the design canvas. Cream page, a sage header band with rounded bottom corners on trip screens, mustard and terracotta circles, three-stripe brand bar on Home, white rounded cards, and a dark floating tab bar with a mustard pill for the current tab.
- **Type:** Bricolage Grotesque (bundled), weight 800 with tight spacing for headings.
- **Colours** (light / dark):
  - cream page `#F6F2EA` / `#191B18`
  - card `#FFFFFF` / `#252824`
  - ink `#2D2A26` / `#F1ECE2`
  - sage `#4F6F52` (band `#2F4733` in dark)
  - terracotta `#B5562F` (main action)
  - mustard `#E9C46A`
  - sand buttons `#EBE2CF` / `#33372F`
- Its rules are the `/* ===== SKIN: Sage` block, prefixed `:root[data-skin=sage]`.

## Light, dark and default

- New installs follow the device (`S.theme='auto'`, shown as "Match device").
- A one-time migration (`themeV2`) moved old saved "light" values to "auto", because Light used to be the default. A saved "dark" is kept.

## Adding another look

1. Add a block whose rules all start with `:root[data-skin=KEY]`. Use `:where(:root[data-skin=KEY])` for plain element rules (`button`, `input`, `h2`), so that component class rules still win.
2. Add `KEY:{name,bar:[light,dark]}` to `SKINS`. The optional `trip:[light,dark]` sets the status-bar colour on trip screens.
3. Bump `CACHE` in `sw.js`, and add any new font file to its `FILES`.
4. To change the default look, change the `'scrap'` fallback in `applyTheme()` and in the Settings Style picker.

## Country facts (`country-facts.json`)

Shown in the Guide tab for international trips. `help` = State Department page name (`s`), emergency numbers (`e`), embassy city and phones (`c`, `p`, after-hours `a`).

- **Emergency numbers:** list one only if the country's travel.state.gov page and Google's libphonenumber `ShortNumberMetadata.xml` agree. If they don't, leave it out; the app then tells people to check the official page.
- **Embassy phones:** from the same travel.state.gov pages. Update `checked` when you re-check them.
- **Entry rules:** never store them, only link.
- **Plugs:** worldstandards.eu and worldpopulationreview.com. **Driving side:** worldstandards.eu. **Currencies:** Unicode CLDR.

## Flights with connections

A flight booking keeps its flights in `b.legs` (`from,to,airline,num,start,end,term,gate,aterm,seats`). The booking's own `from`, `to`, `start`, `end` and `provider` are a summary made by `sumLegs()`; never edit them separately. Flights saved before this have no `legs` and are split only when edited (`legsFrom()`). Use `legsOf(b)` for one entry per flight, `calLegs(b)` for calendar events, `flightsOf(t)` for time zones. A return trip is its own booking.

## Next up, Tonight and getting to the airport

- **Next up** (`nextUp()`, `heroCard()`) is the next thing to do on the trip, whatever kind: any start or end of a booking, the person's own reminders, and to-dos due within a day. A flight is placed by when to set off until that time has passed. Anything new that has a deadline belongs in `nextUp()`.
- **Tonight** (`tonightCard()`) shows the hotel or ship for tonight during a trip.
- **Airport times** live in `S.apt` (`{ORD:{drive,early}}`, minutes), one entry per airport, on this device only, because each person's drive differs. They are in backups, not in synced trips. With no drive time saved, the reminder says "Be at the airport", never "Leave".

## Times and status are never guessed

- A booking's `start` and `end` can be a date alone (`2027-05-10`). Test with `hasT()`, compare with `isBefore()`, and use `lastMs()` to ask whether it has passed. Show "Time not set" where the time matters (`noTime()`).
- `dtPair()` turns an `<input data-dt>` into a date box and a time box that still read and write as one value.
- New bookings start as `planned` ("Not booked yet") and become `confirmed` when a confirmation number is typed, unless the status was picked by hand.
- Duplicating a trip clears numbers, costs, seats, gates, and flight and train times, and sets every booking to `planned`.

## Cruises and balance due

- A cruise keeps `ship`, `cabin`, `deck`, `dine` and `ports` (`[{name,date,arr,dep}]`). `dep` is the all-aboard time, not the sailing time. Read ports with `portsOf()`. They show on their day, in Next up and in calendar alerts (an hour before).
- `b.due` (a date) and `b.bal` (an amount) are what is still owed. `balTodo()` keeps one to-do, `bd-` plus the booking's id, and runs from `freeTodo()`. `balCards()` shows it on Today from two weeks before. Ticking the to-do or tapping Mark paid runs `markPaid()`, which clears both.

## Notes, places and linked dates

- **Notes:** add `data-rich` to a `<textarea>` with an `id` and it gets the B / I / U / list toolbar. It saves plain text with light marks (`**bold**`, `__underline__`, `~~italic~~`, `- ` bullets). Show it with `noteHTML()` inside an element with class `rtx`; use `noteTxt()` for calendars and other plain-text places.
- **Where field:** `destify(input)` shows places as tags and keeps a comma list in the input, so `trip.dest` is still plain text. Places missing from `cities.json` go in `AREAS`. Parks go in `parks.js`. Compare place names with `placeKey()`, never raw text, so St./Saint, Ft./Fort, Mt./Mount, hyphens and apostrophes all match.
- **Dates:** any start and end pair should use `linkDates(start, end)`, so the end calendar opens at the start date.

## Parks (`parks.js`)

- All 65 U.S. national parks and 60 Illinois state parks, one line each: name, short names, state, towns to stay in, airports, note. It is part of the page's own files, so it works offline.
- To add a park, add a line. Airport codes must be in `airports.json`. Bump the cache name in `sw.js`.
- Picking a park shows its towns and airports under the Where field (`drawNear()`). They are only suggestions: never add a town or airport until it is tapped.
- Park trips also offer those towns in the hotel and idea city boxes (`nearTowns()`) and those airports in an empty flight To box (`nearApts()`).
- Park names can contain "and", so read `trip.dest` with `destPlaces()`, never by splitting it yourself.

## Itinerary tab (`plan` in the code)

- Two views, saved in `S.planView`: Summary (default, `agenda()`) and Details (`'det'`, `dayFold()`). To change the default, change the `S.planView==='det'` test in `tripTab()`.
- Summary shows one row per item (`agRow()`), wrapped and never cut off. It leaves out cancelled bookings, meals with nothing planned, booking notes and dining ideas not pinned to that day. Tapping a booking opens `bookPeek()`; tapping a day header opens that day in Details.
- To-dos sit on their due date. Ones due outside the listed days go under "Before the trip" or "After the trip" (`looseTodos()`).
- Any idea can have a day (`x.day`). Ideas with a meal show under that meal; the rest come from `pinnedIdeas()`. Ideas are always tagged "Idea", so they never look booked.
- **Print or share** (`shareSheet()`): a fixed copy of the summary, drawn on Letter pages (`sheetPages()`), used for the preview, the PDF (`pdfOf()`) and printing. Its content comes from `sheetData()`, which uses the same `agendaItems()` as the Summary. Confirmation numbers and to-dos are left out unless ticked; the ticks are never remembered.

## Paste a confirmation (`confirm.js`)

- `readConfirmation(text, trip)` reads confirmation text (from an email, website or PDF) on the device and returns what it found. It has no page code, so it can be tested in Node. `pasteForm()` asks for the text, `fromPaste()` turns the result into a draft, and `bookingForm()` shows it for checking. The Type it in / Paste the confirmation switch (`addWay()`) keeps what was entered on both sides.
- A number by itself (`loneNum()`) can't be looked up, so the app asks what it's for and opens the form with the number filled in.
- **Never save on its own, never send or keep the text.** If something is unclear, leave it out or add it to `check`; a blank box is better than a wrong one. The card at the top of the form names what wasn't found.
- New email layouts: add a sample to your tests first, then the pattern. Dates that could be day-first or month-first are settled by other dates in the email, then by the trip's dates.

## Free cancellation

`b.free` is the deadline in local time there. `freeTodo()` keeps one to-do for it, with the id `fc-` plus the booking's id. Call it wherever a booking is saved or removed.

## Private trip links (sync)

- **Parts:** `sync.js` has the encryption, the calls to storage and the merge rules. The screens and timing are under "Private trip links" in `index.html`. `sync/` is the storage service: a Cloudflare Worker (`worker.js`) with one D1 table (`schema.sql`). `SYNC_URL` in `index.html` is its address; leave it empty to hide the feature.
- **Adding a field to a trip, booking, packing item and so on:** add it to `cleanTrip()` or it will be dropped by imports and links, then raise `FORMAT` in `sync.js`. Copies of the app with a lower number stop syncing until they update, instead of erasing the new field. If fields only make sense together (like start and end), group them in `TOGETHER`.
- **Changing a trip in code:** change it, then call `save()`. That is what marks the change for syncing.
- **Stays on the device:** `calSent`, `S.loyalty`, traveler profiles and Docs. Don't add them to `cleanTrip()`.
- **Deploying the service:** changing `sync/` here doesn't update Cloudflare. Paste `worker.js` into the Worker's editor there and deploy. No keys or tokens belong in this repo.
