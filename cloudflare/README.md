# Cloudflare Pages deployment

The public portfolio, contact form, analytics and owner dashboard run on Pages with a D1 binding. Visitors can see the portfolio without a Google account. Only the owner sign-in page loads Google's sign-in library.

## Deploy from GitHub

1. In Cloudflare Workers & Pages, create a Pages project and import the portfolio repository. Select `main` and keep the root at the repository root.
2. Choose no framework preset. Set the build command to `npm run build` and the output directory to `cloudflare-dist`. Use Node 22.16 or later. Publish the production branch.
3. Create a dedicated D1 database and bind it as `DB` in production. Redeploy after changing bindings. On first use the Worker creates the contact, activity and session tables if missing. No existing data is imported. Without D1 the public form opens a draft in the visitor’s email app, and private routes are disabled.
4. To enable owner sign-in, register a Web application client in [Google Auth Platform](https://console.cloud.google.com/auth/clients). Add the production origin (scheme and host only) under Authorized JavaScript origins. This uses the Google Identity Services popup callback. It does not need a client secret. If the app is in testing, include the owner in the test audience.
5. In the production Pages settings, provide the three server settings below and redeploy. Keep production D1 and authentication settings off branch previews.

| Setting | Value |
| --- | --- |
| `OWNER_ROUTE` | A single private path segment. Use lowercase letters, digits and hyphens. |
| `OWNER_EMAIL` | The exact Google account allowed to manage the portfolio. |
| `GOOGLE_CLIENT_ID` | The Web application OAuth client ID. |
| `OWNER_GOOGLE_SUB` | Optional Google account subject ID for additional pinning. Required for third-party email addresses outside Gmail and Google Workspace. |

Open the configured route to sign in. The server validates the Google ID token and checks the authorized email and login challenge. Sessions expire after six hours. Sign out to invalidate the current session and clear its cookie. If any required setting is missing, the dashboard stays disabled. Keep the route and owner settings in the Pages dashboard.

## Verification

Run `npm ci`, `npm test` and `npm run test:pages`. The second suite uses the compiled Worker with a temporary Miniflare D1 database and a mock identity provider. It covers the original public form, repeat submissions, anonymous counts, Google account matching, session use and logout. After deployment, confirm the public page in a signed-out window, then open the private dashboard using the approved account.

The [Pages worker](worker.ts) serves the root and API endpoints. Only the output directory is intended for deployment. It contains public assets and the Pages server entry point. Keep other repository files, certificates outside the public assets, local state and login settings outside this directory.
