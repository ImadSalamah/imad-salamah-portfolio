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

- **Live preview** shows your draft privately. The preview refreshes as you type. Use **Mobile** or **Expand** on a large screen. On a phone, close the preview to return to the editor. Previews do not send messages or count as visits, opens or skill clicks.
- **Profile** edits the title, introduction, About me paragraphs, photo and availability. The photo appears in About me. Upload a JPEG, PNG or WebP up to 5 MB, remove it or choose **Use original**. Choose Hidden to remove the availability label.
- **Experience** lets you add, reorder, hide, remove and edit roles. An upcoming role switches to Present the month after its start month. Choose Current on your first day to show it earlier. An ending role stays current through the specified last day in Palestine, or the end of the month if no day is entered.
- **Projects** manages the gallery, case studies, HTTPS links, artwork and order. Editing or moving a project preserves its existing link. Hide an item to retain it privately. Removed projects keep aggregate historical opens.
- **Skills** manages up to 36 keys. Choose a name, icon, area of use and example. Renaming and reordering keep the same click history.
- **Certificates** also controls the university scan under Education. Remove the scan to hide its link, upload a replacement, or choose **Use original**. The training section supports up to 40 entries. Each can include a title, issuer, dates, duration, notes and a scan or PDF up to 5 MB. Use the visibility switch to hide an entry and the move buttons to change its position. Empty sections disappear.
- **Publish changes** publishes the entire draft together. Unsaved text stays in the current tab. The server stages new files privately for preview and cleans up unlinked uploads after 48 hours on the next upload. **Discard** reverts the draft. An outdated tab cannot overwrite a newer publication.
- **CV** accepts a public PDF up to 5 MB. **Preview PDF** opens the local selection. **Publish PDF** replaces both public links after confirmation and works independently of other draft edits.
- **Version history** saves the previous public state with each publication, starting with the first change after this feature was deployed. Preview a version and its CV before choosing **Restore**. Restoring immediately republishes that content, including the photo, certificates and CV, and saves the version it replaces. This history excludes messages, analytics and notification settings. Dates in the portfolio still reflect the current day in Palestine.

Dashboard uploads and versions live in D1. Only the owner can access drafts and superseded uploads through the site. Original assets bundled with the public repository remain publicly accessible, even when hidden. Keep original artwork and bundled files in place for old versions. Back up D1 separately for disaster recovery.

For code updates, edit [app/portfolio.html](app/portfolio.html) or [app/content.ts](app/content.ts), then run `npm run static` to regenerate [dist/index.html](dist/index.html). Update the CSS, JavaScript, local fonts, original CV and artwork under [dist](dist).

- The opening keypad stays still. Scrolling rotates the individual project keys. Reduced motion switches to a list.
- Each project summary has a direct link. A skill key shows an example of how I used that tool.
- The profile, experience timeline, university degree and course certificates follow the project gallery. Selecting **View degree certificate** loads the scan in the same viewer as training certificates.
- The theme switch stores a color preference in the browser.

## Private dashboard

The [dashboard](app/dashboard) displays page views, project opens, CV download clicks, skill clicks and messages. Skill rankings count individual clicks, including repeats, from the time tracking was deployed. The date filters cover 7, 30 or 90 days and all time. The inbox lists messages newest first and opens a draft when the owner chooses to reply. The site counts events, including repeat views, and stores UTC daily totals. It does not assign visitor identifiers.

The server checks the signed-in owner before querying the database. The private route, site configuration and inbox records are excluded from the application export. A static host cannot serve the dashboard.

## Email alerts

Open **Edit portfolio → Email alerts** to view the destination, pause or enable notifications, check the latest delivery request or send a test. On first use, follow the activation link in the FormSubmit email for this site. Check spam if necessary. An accepted request confirms handoff to the mail service. Check the receiving inbox to verify delivery.

A new saved contact triggers one background notification. FormSubmit receives the destination email address, a generic notification, the public site URL and request time. The visitor's name, email, message and private dashboard URL stay out of that request. The Worker retries a temporary server error once on a later visit within 24 hours. If mail is unavailable or the limit of 30 notifications per hour is reached, the original message stays in **Inbox**.

## Test and prepare the server

Use Node 24. The test suite uses synthetic data in an in-memory SQLite database.

```sh
npm ci
npm test
npm run test:pages
```

See [server setup and artwork](source/README.md) for the separate Sites deployment and the optional Blender pipeline. The connected Cloudflare Pages project builds from the main branch. The static preview and separate Sites build do not use the Cloudflare content editor.
