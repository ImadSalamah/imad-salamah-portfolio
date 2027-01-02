# Cloudflare Pages deployment

The public portfolio, contact form, analytics and private dashboard run on Pages with a D1 binding. Visitors can browse without an account. The site has one owner, who signs in using an email address and a password. There is no public registration or external sign-in provider.

## Deploy from GitHub

1. Create a Pages project and import this repository. Select `main` and keep the root at the repository root.
2. Choose no framework preset. Set the build command to `npm run build` and the output directory to `cloudflare-dist`. Use Node 22.16 or later.
3. Create a dedicated D1 database and bind it as `DB` for production. The Worker creates any missing tables on first use. No existing data is imported. Without D1 the form opens a draft in the visitor’s email app and private routes stay disabled.
4. Create two production secrets. Set `OWNER_ROUTE` to a private lowercase path segment made of letters, digits and hyphens. Set `OWNER_EMAIL` to the address of the only authorized owner. Keep the database binding and owner settings off branch previews.
5. Redeploy after saving settings. Only publish the build directory. Do not add setup identifiers, deployment settings, passwords or inbox data to the repository.

## Editing and notifications

The Worker creates tables for version history, archived CVs, uploaded media and delivery status alongside the existing content tables. No manual schema changes are needed. Keep D1 attached across releases. Monitor its storage as uploaded files and previous versions accumulate.

On the production portfolio domain, the notification recipient defaults to the public contact address. Other hosts have no recipient unless an operator sets `ALERT_EMAIL` in that environment. Set this to a mailbox you control, then choose **Edit portfolio → Email alerts → Send test email** and confirm FormSubmit's activation email for that origin. Check the destination mailbox for a second test to verify delivery. Test suites mock the mail service. Pausing alerts has no effect on contact storage.

## First password

Open the configured dashboard path with `?setup=1` in a private browser session you control. The page shows the reference of a secure browser cookie. This reference alone cannot sign you in. Only approve your own browser. Never approve a reference supplied by a visitor.

From the authenticated Cloudflare dashboard, go to the project's D1 database, open Console and run this statement after substituting that browser's 64-character reference. An uninitialized owner row must already exist from the preceding step.

```sql
UPDATE portfolio_owner
SET setup_device = '<your browser reference>', setup_expires = unixepoch() + 7200
WHERE id = 1 AND verifier IS NULL
RETURNING id;
```

In the same browser, select **Check approval**. Set and confirm a unique password of at least 15 characters, then save. The browser approval expires after two hours and is consumed on first use. If it expires before setup, repeat these steps for your current browser. Once set, the password cannot be replaced by revisiting this page or running the approval query.

Use the normal private path without any query string for subsequent sign-ins. The browser does the 600,000-iteration PBKDF2-SHA256 derivation over TLS with a random account salt. The Worker treats the result as a credential, applies a separate server-side derivation and saves only a verifier. Failed and successful login requests count toward rate limits. Sessions expire after six hours. Use **Sign out** on shared devices.

## Verification

Run `npm ci`, `npm test`, `npm run test:pages` and `npx tsc -p cloudflare/tsconfig.json`. The Pages suite runs locally with a temporary D1 database. It tests first-use approval, ownership checks, expiration, throttling, session revocation, the contact inbox, aggregate counters, private previews, media visibility, version restoration and mail delivery handling. Confirm the public page on the production domain, then open the private path to verify the sign-in form.

The [Pages Worker](worker.ts) serves the root, authenticated dashboard and API endpoints. The [build script](../source/build-pages.mjs) copies the public assets and compiles the Worker. Only approved public certificates belong in the build. Keep private files, local state and credentials out of the published directory.
