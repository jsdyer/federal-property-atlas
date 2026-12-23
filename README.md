# Federal Property Atlas

[Open Federal Property Atlas](https://coolcode.ca/federal-property-atlas/)

Explore Canadian federal parcels, buildings and custodians. Browse Canadian housing and sale listings by province or territory and compare shared property numbers.

<!-- coolcode:guide -->
Start with Familiar places. Look up the Montréal corporation on the CN Tower parcel, the buildings on Parliament Hill or the office above 83° north on Ward Hunt Island. Search across Canada or choose a province or territory. Try Banff Upper Hot Springs to find a building inside a much larger parcel. Open Brandon in the comparison to see which directory parcel shares a number with a housing proposal and a sale listing.
Use quotation marks around a name to require a complete phrase. If the federal directory lacks that phrase, search housing and sale listings in Surplus Crown.
<!-- /coolcode:guide -->

The regular search accepts partial words in any field and order. For example, “Shannon” and “Park” can occur in “Parking Lot and Shannon Hill”. The full phrase option requires whole words together in a single field and ignores accents and case. Surplus Crown opens only when clicked. Its link carries the words and selected region as a broad search, without assuming a shared property number.

## [Familiar places](https://coolcode.ca/federal-property-atlas/familiar/)

Edit `web/familiar.json` to add a stable anchor, exact record ID, reader label and question or observation. Check the story against the current source before changing it. The first three available places appear beside the search. Each build reads current fields from the edition and skips missing IDs. Removing a record cannot establish a sale. Use the normal build and publication procedure below.

## Compare the two federal files

[Follow a federal property](https://coolcode.ca/federal-property-atlas/compare/) reads the deployed editions of both tools when you open it. Try [Port Moody](https://coolcode.ca/federal-property-atlas/compare/?region=BC&property=62889) or [Greenwood](https://coolcode.ca/federal-property-atlas/compare/?region=NS&property=02717). Search either name, filter by province or switch to numbers present in just one tool. Links preserve the search in the address. Reopening or sharing one sends those terms to CoolCode.

The comparison groups by province and the full federal property number, preserving leading zeros and all parcels. A housing proposal can cover only part of a larger property. The two publishers can give different names, points and dates. A shared number alone establishes neither vacancy nor sale. Browse federal listings in every represented province or territory. Try [Brandon](https://coolcode.ca/federal-property-atlas/compare/?region=MB&property=12455) for two listings under one number. Parcel matching covers every province and territory. The comparison keeps unnumbered listings separate and excludes provincial disposals. No address or proximity guesses are used.

Both tools retain their own weekly refresh. For local comparison testing serve their built directories under sibling paths named `federal-property-atlas` and `surplus-crown` on the same origin.


## Using the records

The unit is one DFRP parcel. Retain property and parcel numbers, including leading zeros. Building counts and floor areas come directly from the parcel summary. Buildings can have their own construction dates and condition fields. Site IDs are attached to the whole property. Properties can cross provincial borders. The importer verifies each linked site ID and full property number against the Federal Contaminated Sites Inventory, then uses the region listed for that site in Toxic Ground. Sites without a recognized domestic region open by exact ID in Contaminated Places. The 20 manually matched properties in the fixed March 2026 Parks Canada edition provide supplementary heritage context. Most rows in that register do not carry a DFRP property number. Do not infer a property’s legal heritage status from a missing match. Vacancy and disposal decisions are outside the directory.

The default All Canada view combines the thirteen regional files. Choosing one province or territory loads only its file and clears any previous local filters. A shared region link without a search opens that whole region. The list shows both property and parcel numbers. A violet ring marks the mapped point or group containing the selection. Search, filter and download every matching record. Selecting a result exposes a shareable record URL. The local Natural Earth backdrop and zoomable point groups work from the deployed files. The optional street-map switch requests tiles from OpenStreetMap. Sources without coordinates still appear in the list and export.

## Expanding coverage

The domestic filter includes all Canadian provinces and territories. The source also contains properties abroad, which are outside this map. A new domestic label fails the refresh until reviewed. Keep the codes in `scripts/edition.py` and `web/compare/match.mjs` aligned. The collector rejects missing regions and a drop of more than one fifth in any regional parcel count. Investigate changes against the Treasury Board XML before revising checks. Use `COOLCODE_SOURCE_DIR` to replay a local directory containing `dfrp.zip`, `heritage.csv` and `fcsi.zip`.

To add a related heritage designation, verify the property number, location and designation against both files before editing `MATCHES` in `scripts/refresh.py`. The link supplies context for the property. The legal designation may cover only part of it. Keep exact IDs and test all links with `python tests/browser_smoke.py` after the normal build. Push code and validated regional files to main for Pages publication.

## Sources and verification

- [Federal Contaminated Sites Inventory](https://open.canada.ca/data/en/dataset/1d42f7b9-1549-40aa-8ac6-0e0302ff2902)
- [Directory of Federal Real Property](https://open.canada.ca/data/en/dataset/08013e71-101a-457c-af76-c7b13a08ff64)
- [Parks Canada heritage designations (March 2026)](https://open.canada.ca/data/en/dataset/49d5ba7d-d860-40d9-9183-892979e4acbe)

Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada). Province and state outlines derive from the [Natural Earth 1:50m admin-1 with lakes](https://www.naturalearthdata.com/) public-domain dataset. The bundled [Leaflet](https://leafletjs.com/) license is in web/vendor/LICENSE. The street layer contains © OpenStreetMap contributors.

The site derives dates and counts from each successfully retrieved edition. A weekly GitHub Actions job fetches and validates the source files, checks the app and commits the resulting snapshot. A failed refresh leaves the last working deployment available. The static build expands checked-in regional gzip files. No registration or API key is required.

Run `python scripts/refresh.py` to retrieve sources, `python -m unittest discover -s tests` and `node --test tests/*.test.mjs` for validation, and `python scripts/build.py` to build the site. For local preview run `python -m http.server --directory dist`.

<!-- schedule-reliability -->
## Schedule reliability

GitHub Actions schedules refreshes through [pages.yml](.github/workflows/pages.yml). GitHub can disable public schedules after 60 days of inactivity. The weekly [schedule guard](.github/workflows/schedule-guard.yml) asks GitHub to keep the listed workflows and the guard itself enabled. It can restore workflows disabled for inactivity, respects manual disables and never collects data.

The [CoolCode VPS watchdog](https://github.com/jsdyer/jsdyer.github.io/tree/main/services/refresh-watchdog) checks the central registry every five minutes. With GitHub App access, it can request an overdue run through GitHub Actions after a grace period. A dispatch alone does not confirm publication. Compare the [run history](https://github.com/jsdyer/federal-property-atlas/actions) with the [published freshness data](https://coolcode.ca/federal-property-atlas/data/status.json).
<!-- /schedule-reliability -->
