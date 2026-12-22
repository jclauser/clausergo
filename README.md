# ClauserGo

An offline-first trip planner you install from the browser: bookings, packing lists, documents and reminders in one place.

**Open it:** https://jclauser.github.io/clausergo/
On iPhone, open the link in Safari, tap Share › Add to Home Screen. On Android, open it in Chrome and choose Install app.

- Trips, packing lists and documents are stored on your own device, and no account is needed.
- To open a trip on another device or share it, open the trip and tap Share. Only trips you share this way leave your device, scrambled (AES-256) with a key that is only in the link. Photos, PDFs, traveler profiles and loyalty numbers are never sent.
- Anyone with a trip's link can see and change that trip. You can turn the link off at any time.
- Back up before a big trip: Export all trips, or Trip info › Save as PDF.

Airport list (airports.json) is built from OurAirports data (public domain), https://ourairports.com/data/ - airports with scheduled service and an IATA code.

Airport time zones (airport-zones.json) are worked out from the same data's coordinates with timezonefinder. Used by "Add to Google Calendar".
City list (cities.json) is built from GeoNames data (CC BY 4.0, https://www.geonames.org/) via the all-the-cities package, with region names from the cities.json package.

Fonts (all SIL Open Font License, see fonts/): Plus Jakarta Sans (Ocean look), Work Sans and Caveat (Scrapbook look), Bricolage Grotesque (Sage & Terracotta look).
Design rules and how to switch looks: DESIGN.md.
