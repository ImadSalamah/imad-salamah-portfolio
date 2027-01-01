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

Edit [app/portfolio.html](app/portfolio.html) and run `npm run static` to regenerate [dist/index.html](dist/index.html). The template also drives the hosted page. Update the CSS, JavaScript, local fonts, CV and artwork under [dist](dist).

- The opening keypad stays still. Scrolling rotates the individual project keys. Reduced motion switches to a list.
- Each of the three project summaries has a direct link. A skill key shows an example of how I used that tool.
- The profile, experience timeline, university degree and course certificates follow the project gallery. The public export offers the degree by email.
- The theme switch stores a color preference in the browser.

## Private dashboard

The [dashboard](app/dashboard) displays page views, project opens, CV download clicks and messages. The date filters cover 7, 30 or 90 days and all time. The inbox lists messages newest first and opens a draft when the owner chooses to reply. The site counts events, including repeat views, and stores UTC daily totals. It does not assign visitor identifiers.

The server checks the signed-in owner before querying the database. The private route, site configuration and inbox records are excluded from the application export. A static host cannot serve the dashboard.

## Test and prepare the server

Use Node 24. The test suite uses synthetic data in an in-memory SQLite database.

```sh
npm ci
npm test
npm run test:pages
```

See [server setup and artwork](source/README.md) for the separate Sites deployment and the optional Blender pipeline. Pushing changes to this repository is independent of publishing the live site.
