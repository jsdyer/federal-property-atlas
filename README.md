# Federal Property Atlas

[Open Federal Property Atlas](https://coolcode.ca/federal-property-atlas/)

Explore BC and Nova Scotia federal parcels, buildings and custodians. Browse Canadian housing and sale listings by province or territory and compare shared property numbers.

<!-- coolcode:guide -->
Open Familiar places to find the Old Town Clock in the Halifax Citadel parcel or compare the custodians of Peggy’s Point and Fisgard lighthouses. Try Brandon to see a sale listing alongside a housing proposal in Manitoba. Open Clements Park in the property comparison to see why the housing site and the larger CFB Greenwood directory entry share number 02717. Follow either record to its map. For a heritage example, search Fisgard in BC and open property 17454.
<!-- /coolcode:guide -->

## [Familiar places](https://coolcode.ca/federal-property-atlas/familiar/)

Edit `web/familiar.json` to add a stable anchor, exact record ID, reader label and question or observation. Check the story against the current source before changing it. The first three available places appear beside the search. Each build reads current fields from the edition and skips missing IDs. Removing a record cannot establish a sale. Use the normal build and publication procedure below.

## Compare the two federal files

[Follow a federal property](https://coolcode.ca/federal-property-atlas/compare/) reads the deployed editions of both tools when you open it. Try [Port Moody](https://coolcode.ca/federal-property-atlas/compare/?region=BC&property=62889) or [Greenwood](https://coolcode.ca/federal-property-atlas/compare/?region=NS&property=02717). Search either name, filter by province or switch to numbers present in just one tool. Links preserve the search in the address. Reopening or sharing one sends those terms to CoolCode.

The comparison groups by province and the full federal property number, preserving leading zeros and all parcels. A housing proposal can cover only part of a larger property. The two publishers can give different names, points and dates. A shared number alone establishes neither vacancy nor sale. Browse federal listings in every represented province or territory. Try [Brandon](https://coolcode.ca/federal-property-atlas/compare/?region=MB&property=12455) for two listings under one number. Parcel matching covers BC and Nova Scotia only. The comparison labels other places as outside coverage, keeps unnumbered listings separate and excludes provincial disposals. No address or proximity guesses are used.

Both tools retain their own weekly refresh. For local comparison testing serve their built directories under sibling paths named `federal-property-atlas` and `surplus-crown` on the same origin.


## Using the records

The unit is one DFRP parcel. Retain property and parcel numbers, including leading zeros. Building counts and floor areas come directly from the parcel summary. Buildings can have their own construction dates and condition fields. Exact DFRP-to-FCSI site IDs open the companion tool. The eight manually matched properties in the fixed March 2026 Parks Canada edition provide supplementary heritage context. Most rows in that register do not carry a DFRP property number. Do not infer a property’s legal heritage status from a missing match. Vacancy and disposal decisions are outside the directory.

Choose a region for place suggestions. The list shows both property and parcel numbers. A violet ring marks the mapped point or group containing the selection. Search, filter and download every matching record. Selecting a result exposes a shareable record URL. The local Natural Earth backdrop and zoomable point groups work from the deployed files. The optional street-map switch requests tiles from OpenStreetMap. Sources without coordinates still appear in the list and export.

## Sources and verification

- [Directory of Federal Real Property](https://open.canada.ca/data/en/dataset/08013e71-101a-457c-af76-c7b13a08ff64)
- [Parks Canada heritage designations (March 2026)](https://open.canada.ca/data/en/dataset/49d5ba7d-d860-40d9-9183-892979e4acbe)

Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada). Province and state outlines derive from the [Natural Earth 1:50m admin-1 with lakes](https://www.naturalearthdata.com/) public-domain dataset. The bundled [Leaflet](https://leafletjs.com/) license is in web/vendor/LICENSE. The street layer contains © OpenStreetMap contributors.

The site derives dates and counts from each successfully retrieved edition. A weekly GitHub Actions job fetches and validates the source files, checks the app and commits the resulting snapshot. A failed refresh leaves the last working deployment available. The static build expands checked-in regional gzip files. No registration or API key is required.

Run `python scripts/refresh.py` to retrieve sources, `python -m unittest discover -s tests` and `node --test tests/*.test.mjs` for validation, and `python scripts/build.py` to build the site. For local preview run `python -m http.server --directory dist`.

<!-- schedule-reliability -->
## Schedule reliability

Public GitHub repositories can have scheduled workflows disabled after 60 days of inactivity. A separate weekly [schedule guard](.github/workflows/schedule-guard.yml) calls GitHub's enable-workflow API for an explicit list of refresh workflows and itself. It can restore workflows disabled for inactivity, preserves manually disabled workflows, and runs independently of collection failures.

This is an interim mitigation, not a scheduling guarantee: GitHub does not document active-workflow renewal as a permanent exemption, and scheduled runs can be delayed or dropped. A scheduler on our own Linux server is the planned independent trigger. The guard does not collect data, create dummy commits, or change source/check timestamps; successful collection and published data freshness still need monitoring.
<!-- /schedule-reliability -->
