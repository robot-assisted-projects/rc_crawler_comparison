# Micro RC Crawlers

[Open the live catalog](https://robot-assisted-projects.github.io/rc_crawler_comparison/)

A searchable, static comparison site for small-scale RC crawlers. It uses React, TypeScript and Vite. There is no backend. Bookmarks stay in the current browser. Hosted comparisons use hash links that work without a routing service.

## Development

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
npm test
npm run build
npm run standalone
```

The dev server uses port 3000. Deploy the contents of `dist/` for normal hosting. The separate standalone build writes `standalone/index.html` with all photos, code and fonts embedded. The copy-link action is available on the hosted site. Source links require an internet connection.

## GitHub Pages

The live site uses **Settings → Pages → Deploy from a branch → gh-pages → / (root)**. The [Pages workflow](.github/workflows/pages.yml) runs on pushes to the default branch. It installs locked dependencies with Node.js 24, runs the catalog tests and builds the app. A failed test or build stops the deployment.

Only the compiled site is copied to `gh-pages`. GitHub Pages publishes from that branch. Make all changes to the source and data on the default branch. The next publication replaces generated assets. To redeploy manually, open **Actions → Deploy Micro RC Crawlers to GitHub Pages → Run workflow** and select the default branch.

Vite uses relative asset URLs so the same build works at the domain root and under a project path such as `/rc_crawler_comparison/`. Comparison links use URL fragments, so refreshing a shared link needs no server redirects. Use `#scale/35-36` and `#scale/30-32` to browse grouped sizes. Exact sizes remain available from the dropdown or via links like `#scale/36` and `#scale/30`. The same keys work with `#brushless/30-32` and `#saved/30`. Share the guide at `#guide` or link to an individual topic such as `#guide/runtime` or `#guide/reliability`. Open `#guide/brushless` for complete trucks and upgrade paths. Use `#brushless`, `#brushless/24` or `#brushless/18` for models sold with brushless electronics installed.

## Changing the catalog

All factual records and photo credits live in `data/`. The site imports these files locally. Editing React components does not require changing the underlying records. Use **About → Download catalog data (JSON)** to export the complete catalog, credits and unverified entries together.

| File | Contents |
| --- | --- |
| `micro.json` | 1:43, 1:36, 1:35, 1:32 and 1:30 vehicles, including all 12 HB R43 variants under R4302 |
| `mini.json` | 1:24 vehicles and the DIY project |
| `large.json` | 1:18 vehicles |
| `unverified.json` | Unresolved identities and links to separately documented alternatives |
| `guide.json` | Scale settings, ownership advice, advertised run time examples and supporting links |
| `ownership.json` | Motor type, battery access, parts support, repair difficulty, evidence notes and additional sources by model ID |
| `ratings.json` | Filter choices and explanations for each ownership rating and motor type |
| `metadata.json` | Research date and measurement units |
| `photos.json` | Original image URL, source credit and WebP filename by model ID |

To add a vehicle, copy a record in the appropriate JSON file and give it a unique, stable lowercase ID. The ID connects the record to bookmarks, comparison links and photos. Record the exact scale on each model. Use `RTR`, `ARTR`, `Kit` or `DIY` for build type. Brushless counts cover installed systems, including ARTR trucks that require their own battery. Use the denominator for scale, millimeters for lengths, grams for weight and minutes for run time. `tires` is the outer diameter. Set unknown values to `null`. A price is a snapshot of a US dollar listing. For a local listing only, keep `price` null and provide `localPrice` with currency, from and to. A local listing does not enter USD range calculations.

Use `aliases` for extra search terms such as part numbers and alternate names. Where documented, record `weightBasis` as `with battery` or `without battery` and use `clearancePoint` to identify where ground clearance was measured. These qualifiers appear in the specs and comparison table.

Add a matching entry to `ownership.json`. Use the values defined in `ratings.json` and explain your assessment in `batteryNote`, `partsNote` and `repairNote`. Cite additional manuals and parts listings under `sources`. The app merges these fields and links into each exported model. Mark weak evidence as unknown or unverified. Assess the configuration as sold. Keep aftermarket upgrades in the model notes and guide.

Record the source links and describe conflicting measurements, variants or uncertainty in `notes`. The evidence category identifies the kind of primary source. It does not establish independent verification. Check the relevant sources before buying, especially for included electronics, battery capacity and regional pricing.

Add a corresponding WebP under `assets/images/` and credit it in `photos.json`. Product photos belong to their respective owners. The MRC24 and Smawler photos show community builds. The Electrobotic photo shows retail packaging. Confirm image usage rights before publishing a public copy.

## Changing the interface

- `src/Guide.tsx` displays the guide. Length ranges, model counts and USD price ranges for ready-to-run trucks come from the catalog. The `scales` array on each entry in `data/guide.json` determines the membership and display order of the navigation groups. Include each exact scale once.
- `src/layout.ts` sets the featured order. Other entries appear afterward.
- `src/catalog.ts` defines the field types, comparison groups, search, units, filtering and sorting.
- `src/Browse.tsx`, `src/Compare.tsx` and `src/Dialogs.tsx` contain the main views.
- `src/main.tsx` handles navigation, bookmarks and selection state.
- `src/ui.tsx` and `src/style.css` contain shared UI and styling. Product framing is controlled by CSS. A missing photo falls back to a text label.

Run `npm test` after catalog changes. It checks required fields, units, URLs, image files, search, filtering and sorting. Run the build to type-check the application and refresh the generated files.
