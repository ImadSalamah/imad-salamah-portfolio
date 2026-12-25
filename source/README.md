# Imad Salamah

The site is a static ES module application. Serve the dist directory at the HTTP root. All type and motion assets are local. The site requires no API credentials and no build step.

## Content

Edit the biography, experience, skills, training, project descriptions and contact links in dist/index.html. Each case study summarises the project, Imad’s contribution and the technologies used.

Keep the downloadable PDF and portrait under dist/profile. Both CV links use Imad_Salamah_CV.pdf. The About section uses imad-salamah.jpg.

## Navigation

Use the section links in the header or the menu on smaller screens. Escape closes the open dialog or menu. The opening keypad is a still image. Its enlarged view supports manual zoom and reset.

## Motion

dist/motion.js uses page position to select a project. Each project has a URL fragment. Short viewports switch to a vertical list. The reduced motion preference also shows a list and keeps each project still.

Each WebP sequence has a small table of little-endian byte offsets. dist/frames.js caches a few frames near the visible angle. The high-resolution still is separate so the page remains readable if a sequence fails to load.

## Optional artwork rebuild

From the repository root, use Blender 4.3 with Cycles, Inter, DM Mono and Space Grotesk. The Blender font paths in source/art/render.py can be adapted to local font installations. The command-line animation pass uses a C++17 compiler, OpenMP and libwebp.

```sh
for name in still clinic retail nursery
do
  blender -b -t 8 -P source/art/render.py -- "$name"
done
mkdir -p source/art/build source/art/developed
g++ -std=c++17 -O3 -fopenmp source/art/film.cpp -lwebp -o source/art/build/develop
cp source/art/frames/console.webp source/art/frames/clinic.webp source/art/frames/retail.webp source/art/frames/nursery.webp source/art/developed/
source/art/build/develop source/art/developed source/art/frames/*[0-9][0-9].webp
node source/pack.mjs source/art/developed
```
