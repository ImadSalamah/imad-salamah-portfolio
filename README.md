# Imad Salamah · Portfolio

A personal software engineering and QA portfolio. Scrolling through the project gallery rotates a set of mechanical keys, one for each project. The site includes the university dental clinic system, retail reporting at The Giving Movement and Yasmeen Al-Sham Nursery.

## Run locally

From the repository root, start a local HTTP server with Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [localhost:8000](http://localhost:8000). The website runs without a build step or API keys. All fonts, stills and animations are included.

## Make changes

- Edit the text, project summaries and links in [dist/index.html](dist/index.html).
- Update the responsive layout in [dist/style.css](dist/style.css) and interactions in [dist/app.js](dist/app.js).
- Adjust scroll motion and the keypad viewer in [dist/motion.js](dist/motion.js). The frame loader in [dist/frames.js](dist/frames.js) reads the files in [dist/motion](dist/motion).
- See [the artwork guide](source/README.md) for the optional Blender rendering and frame packing steps. Font licences are in [dist/licences](dist/licences).

## Profile and navigation

Replace [the CV](dist/profile/Imad_Salamah_CV.pdf) and [portrait](dist/profile/imad-salamah.jpg) in place to update all uses on the site. Keep the same filenames and check the PDF contents before committing to the public repository.

The orange 3D key and Ctrl+K (Command+K on Mac) open quick navigation. Press H for Home, P for projects, A for About, E for experience, S for skills, T for training and C for contact. The menu also works with arrow keys and Enter. Single-key shortcuts can be turned off there. See [dist/navigation.js](dist/navigation.js) for keyboard behavior, dialogs and project transitions.

## Check changes

Test both CV links and the main navigation. Check the three project links, open and close each case study, and try the keypad viewer. Check a narrow viewport and the reduced motion setting as well.

## Hosting

The static site root is `dist/`. Keep this directory under version control. Publishing the hosted site is a separate step from updating this repository.
