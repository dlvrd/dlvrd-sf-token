# DLVRD Salesforce token — emergency PKCE page

**What it is.** A static page that signs you in to Salesforce (your own login, with MFA) and shows a **short-lived access token**, which you paste into Claude's secure credential form for an urgent production change when the desktop is unreachable. **It holds no secret.** PKCE replaces the client secret, and the connected app's consumer key is public by design.

**Decided by Stefan, 10 Nov 2026:** PKCE, signed in as the org's **admin user** — Stefan's named production user is disabled, and he ruled the token goes to admin *(runner, `revenovacomms#18`)*. *(The narrow integration user was the first choice, but a Salesforce Integration licence is API-only and cannot use an interactive login page, which PKCE requires — per Salesforce's documentation, not tested here.)* Hosted on **GitHub Pages** from a small **public** repo, **`dlvrd/dlvrd-sf-token`**, at **`https://dlvrd.github.io/dlvrd-sf-token/`** — GitHub Free does not serve Pages from private repositories. The source of record lives here, `tools/sf-token/`.

**Status:** **live and tested end to end, 10 Nov 2026.** Signed in from Stefan's phone on mobile data, as the admin user with MFA; the token went into the secure credential form; a read-only `/services/oauth2/userinfo` call returned **Admin DLVRD**, HTTP 200; after **Revoke now** the same call returned **HTTP 403 `Bad_OAuth_Token`**. IP Relaxation at *Enforce* did not block the phone — **but whether that phone's address sits inside the org's trusted ranges was not checked, so this does not prove any network will pass.** The 30-minute timeout is **untested**. Configuration: External Client App **`DLVRD_Remote_Token`**, ledger `revenova-migration/training-record/production-survey/emergency-token-app-10nov/` (`revenovacomms#18`–`#20`).

## Two orgs: Production (light) and Sandbox (dark) — added 29 Nov 2026

**Stefan's ruling, 29 Nov 2026:** a remote seat may administer Revenova on his commission, not only in emergencies, and the same holds for the sandbox (`remotecorpus#106`, `#107`). So the page now has a **Production / Sandbox switch**. **The whole page is light for Production and dark for Sandbox, whatever the phone's own dark-mode setting** — at Stefan's request, so the two cannot be confused — with a red **PRODUCTION** or green **SANDBOX** banner, which is repeated above the token. `?org=sandbox` opens the page straight on Sandbox and can be bookmarked. ⚠️ **The Salesforce login page itself is Salesforce's and cannot be themed** — check the address bar there: `dlvrd.my.salesforce.com` is production, `dlvrd--sandbox.sandbox.my.salesforce.com` is sandbox.

**The Sandbox half needs its own External Client App in the sandbox**, set up exactly as steps 1–3 below but in the sandbox, and its Consumer Key in `config.js` → `orgs.sandbox.clientId`. Until then the Sandbox button refuses with *"not configured yet"* (tested against a local copy, 29 Nov). Commissioned to the runner in `remotecorpus#108`.

## How it is used — from a phone

1. Open `https://dlvrd.github.io/dlvrd-sf-token/` **in a private tab** and tap **Sign in to Salesforce**. *(A private tab discards the Salesforce web sign-in when it is closed. Expected behaviour; not yet tested on this page.)*
2. Log in to `dlvrd.my.salesforce.com` as the **admin user**, with MFA.
3. The page shows the token. Tap **Copy token** and paste it into the secure form Claude opens — **never into a chat**.
4. When the job is done, tap **Revoke now** (or let it expire with the session timeout).
5. ⚠️ **Then sign out of Salesforce in the phone's browser.** Revoke ends the **token** only. The sign-in also opens a full admin **web session** on the handset, valid for up to two hours, and Revoke does not touch it *(measured from the org by the runner, 10 Nov 2026 — `revenovacomms#21`)*. **Do not add an automatic logout to the Revoke button:** the admin login is shared with the FlowWolf integration and the command-line session, and a user-scoped logout would take those down *(Stefan's call, `revenovacomms#22`)*.

## What makes it safe, and what does not

- **No standing secret anywhere.** Every token needs your interactive login and MFA at that moment.
- **No refresh token.** The app grants only `api`; if Salesforce ever returns a refresh token, the page warns that the app is misconfigured.
- **Short life.** The connected app's session timeout (step 2) bounds every token.
- **The token never leaves the page except to Salesforce.** It is not stored or logged; the `?code=` is removed from the address bar and history as soon as it is read; a Content-Security-Policy lets the page talk only to `dlvrd.my.salesforce.com`; PKCE and the `state` check stop a stolen sign-in code being reused.
- **What it does not protect against:** the token carries **System Administrator rights** for its lifetime. Anyone you paste it to can act as you until it expires or is revoked. That is why it goes only into the secure form, and why **Revoke now** exists.

## One-time setup

**This org offers External Client Apps, not classic connected apps.** An External Client App never appears under *Manage Connected Apps*; it lives in **External Client App Manager**, and its policies are on the app's own **Policies** tab. The runner's ledger holds the exact labels read off the org.

**The retirement banner on External Client App pages does not apply.** It retires the browser-only implicit flows; Salesforce names the web-server flow with PKCE as their replacement, which is what this app uses *(runner, verified against the release update, `revenovacomms#19`)*.

**1 · External Client App** — Setup → External Client App Manager → **New External Client App**. As built: **`DLVRD_Remote_Token`**, Distribution State *Local*.
- Tick **Enable OAuth** to expose the OAuth section.
- ⚠️ **Then switch the OAuth plugin on — a separate flag from App Status.** If the app was created without OAuth and OAuth added later, the plugin stays **Disabled** while App Status reads *Enabled*, and sign-in fails with *"The external client app or the OAuth plugin is disabled"*. It is `isOauthPluginEnabled` on `ExtlClntAppConfigurablePolicies` (not the `…Oauth…ConfigurablePolicies` type). Found and fixed on the live test, 10 Nov 2026 (`remotecorpus#11`, `revenovacomms#20`). Callback URL **`https://dlvrd.github.io/dlvrd-sf-token/`**, exactly, trailing slash included.
- Selected OAuth scopes: **only** *Manage user data via APIs (api)*. **Do not** add *refresh_token, offline_access* or *full*.
- **Require Proof Key for Code Exchange (PKCE)**: on. **Require Secret for Web Server Flow**: **off** (there is no secret; PKCE replaces it). **Require Secret for Refresh Token Flow**: off.
- Save, then copy the **Consumer Key** into `config.js` → `clientId`.

**2 · Policies on that app** — App Manager → the app → **Manage** → **Edit Policies**.
- Permitted Users: **Admin approved users are pre-authorized**; permission set **`DLVRD_Emergency_Token`** (no permissions in it) assigned **only to the admin user**, and attached to the app. Without the attachment nobody can complete the flow.
- **Timeout Value: 30 minutes**. **High assurance session required**: on (forces MFA). IP Relaxation: *Enforce IP restrictions*. **Measured 11 Nov 2026: the org has zero trusted IP ranges and sessions are not locked to their IP** (`revenovacomms#23`), so this setting restricts nothing today. The earlier note here, that a phone would fall outside trusted ranges, rested on a statement the measurement did not bear out. The web session lasts two hours (`TwoHours`).
- Refresh Token Policy: **Immediately expire refresh token** (belt and braces — the scope already withholds it).

**3 · CORS** — the page exchanges the code from the browser, so Salesforce must accept that origin.
- Setup → **CORS** → **New**: Origin URL Pattern **`https://dlvrd.github.io`**.
- On the same page, tick **Enable CORS for OAuth endpoints** — without it the exchange fails with a network/CORS error.

**4 · Publish** — create the **public** repo `dlvrd/dlvrd-sf-token`, copy in `index.html`, `app.js`, `config.js` (with the Consumer Key), `style.css`, then **Settings → Pages → Deploy from branch → `main` / root**.

**5 · Test once** — run *How it is used* end to end, paste the token into the secure form, and have Claude make **one read-only call** (for example the identity of the token's user). Then **Revoke now** and confirm the same call is refused.

## If something fails

| Symptom | Likely cause |
|---|---|
| *not configured yet* | `config.js` still has the placeholder Consumer Key |
| `redirect_uri_mismatch` | callback URL differs from `redirectUri` — check the trailing slash |
| *network or CORS* on the exchange | step 3 incomplete: origin missing, or *Enable CORS for OAuth endpoints* unticked |
| *The external client app or the OAuth plugin is disabled* | the OAuth plugin flag is off (step 1); App Status alone is not enough |
| refused after login, not an IP error | signed in as a user who does not hold the `DLVRD_Emergency_Token` permission set — only the admin user does |
| IP / *restricted* error at login | not expected while the org has no trusted ranges; if it appears, someone has added ranges — check Setup → Network Access |
| `invalid_grant` | the code was used twice or took too long; start again |
| warning about a refresh token | step 1's scopes include `refresh_token`; remove it |
