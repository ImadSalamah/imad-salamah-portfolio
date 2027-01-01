# Imad Salamah · Portfolio

I test applications and APIs and build software for people who use it every day. This portfolio covers the dental clinic at Arab American University, retail reporting for The Giving Movement and the Arabic storefront for Yasmeen Al-Sham Nursery.

## Publish on Cloudflare Pages

Use the repository root with `npm run build` and publish `cloudflare-dist`. The Pages Worker supports a D1 database and a single owner account with email and password sign-in. See [Cloudflare setup](cloudflare/README.md) for the deployment and verification steps.

## Preview the portfolio

Serve the checked-in [dist](dist) directory from the repository root.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [localhost:8000](http://localhost:8000). The static preview needs no API keys. The contact form opens a draft in the visitor’s email app. Visit counting, inbox storage and the private dashboard run on the server deployment.

## Edit the site

On Cloudflare, sign in and choose **Edit portfolio**. The editor works with the existing D1 binding. The default text and project illustrations come from [app/content.ts](app/content.ts). The first publication saves the complete edited content in D1, so it survives future deployments. Changes made through the editor are not copied back into Git or the static preview.

- **Profile** updates the title, introduction, About me paragraphs and availability. Choose Hidden to remove the status.
- **Experience** lets you add, reorder, hide, remove and edit roles. An upcoming role switches to Present the month after its start month. Choose Current on your first day to show it earlier. An ending role stays current through the specified last day in Palestine, or the end of the month if no day is entered.
- **Projects** manages the gallery, case studies, HTTPS links, artwork and order. Editing or moving a project preserves its existing link. Hide an item to retain it privately. Removed projects keep aggregate historical opens.
- **Publish changes** commits all pending text, role and project edits together. Unpublished edits stay in the tab. **Discard** reverts them. An outdated tab cannot overwrite a newer publication.
- **CV** accepts a public PDF up to 5 MB. **Publish PDF** replaces the served file independently after confirmation. Before the first upload both links serve the original bundled file. Keep an offline copy of any PDF you might want to use again.

For code updates, edit [app/portfolio.html](app/portfolio.html) or [app/content.ts](app/content.ts), then run `npm run static` to regenerate [dist/index.html](dist/index.html). Update the CSS, JavaScript, local fonts, original CV and artwork under [dist](dist).

- The opening keypad stays still. Scrolling rotates the individual project keys. Reduced motion switches to a list.
- Each project summary has a direct link. A skill key shows an example of how I used that tool.
- The profile, experience timeline, university degree and course certificates follow the project gallery. The public export offers the degree by email.
- The theme switch stores a color preference in the browser.

## Private dashboard

The [dashboard](app/dashboard) displays page views, project opens, CV download clicks, skill clicks and messages. Skill rankings count individual clicks, including repeats, from the time tracking was deployed. The date filters cover 7, 30 or 90 days and all time. The inbox lists messages newest first and opens a draft when the owner chooses to reply. The site counts events, including repeat views, and stores UTC daily totals. It does not assign visitor identifiers.

The server checks the signed-in owner before querying the database. The private route, site configuration and inbox records are excluded from the application export. A static host cannot serve the dashboard.

## Test and prepare the server

Use Node 24. The test suite uses synthetic data in an in-memory SQLite database.

```sh
npm ci
npm test
npm run test:pages
```

See [server setup and artwork](source/README.md) for the separate Sites deployment and the optional Blender pipeline. The connected Cloudflare Pages project builds from the main branch. The static preview and separate Sites build do not use the Cloudflare content editor.
