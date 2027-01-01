# Application setup

See the [Cloudflare Pages setup](../cloudflare/README.md) for the standalone deployment.

## Sites deployment

The application uses the Sites Vinext starter, its authenticated hosting boundary and a D1 binding named `DB`. The starter provides the Worker entry point, the Vite raw asset loader and the `@/` import alias. Use the starter with Drizzle ORM 0.45.2 and the Cloudflare Workers types. The public repository includes the application and schema, while each deployment provides its own identity settings.

1. In a private build environment, set `OWNER_PROJECT_ID` to the destination Site ID, `OWNER_EMAIL` to the verified owner account and `OWNER_ROUTE` to a single private path segment. Supply these through the environment. Keep the build output private.
2. From the repository root, run `npm run site`. This prepares a new application directory under `.site-build/`. The build omits the static index to keep the server root route active.
3. Use the generated `app`, `public`, `db` and `drizzle` directories in the Sites starter. Remove its sample root page if present. Retain the starter’s project identity, authentication integration and Worker configuration. Use the included migrations once on a fresh database. Existing databases keep their migration history.
4. Check the owner-only access policy and deploy through Sites. Verify the footer link is visible to the intended owner, a guest cannot read the inbox, and the chart and inbox respond to date filters.

The authentication adapter relies on the hosting service supplying verified identity headers. A direct internet-facing server needs its own verified identity integration. Never trust headers supplied directly by a browser. Keep the configured build directory, credentials, message data and private university scan out of the repository.

## Data

- [Contact](../app/api/contact/route.ts) accepts a name, email, message, blank honeypot and submission UUID. Retries reuse the UUID. The owner can read messages on the dashboard. Email notifications are disabled.
- [Activity](../app/api/activity/route.ts) increments a daily aggregate for page views, each of the three case studies or a CV download click. Browsers with Do Not Track or Global Privacy Control enabled skip these counters.
- [Dashboard queries](../app/dashboard/data.ts) read counts and a page of ten messages from D1. The view groups longer all-time histories by month. The response uses private, no-store caching and escapes incoming message text.

## Artwork

All required assets are included under [dist](../dist). To regenerate them, use Blender 4.3 with Cycles, Inter, DM Mono and Space Grotesk. Adjust the font paths in `source/art/render.py` to the local installation. The animation pass uses C++17, OpenMP and libwebp. The optional share card script uses Sharp.

```sh
STUDIO_OUT="$PWD/dist/keys" blender -b -t 8 -P source/art/render.py -- skills
for name in still clinic retail nursery
do
  blender -b -t 8 -P source/art/render.py -- "$name"
done
mkdir -p source/art/build source/art/developed
g++ -std=c++17 -O3 -fopenmp source/art/film.cpp -lwebp -o source/art/build/develop
cp source/art/frames/console.webp source/art/frames/clinic.webp source/art/frames/retail.webp source/art/frames/nursery.webp source/art/developed/
source/art/build/develop source/art/developed source/art/frames/*[0-9][0-9].webp
node source/pack.mjs source/art/developed
node source/share.mjs
```
