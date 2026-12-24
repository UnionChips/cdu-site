# ComDevsUnion

Static homepage for CDU, the Computer Developers Union, to be served at [computerdevelopersunion.com](https://computerdevelopersunion.com/).

The page is HTML and CSS, plus a small Node server that stores sign-ups. Fonts are self-hosted. There is no analytics and no cookie banner. Email and text links to Stum stay on the page as a backup. A form shows a confirmation only after a row is stored.

## Sign-ups

Local development uses SQLite. Copy the env template and set an admin password before opening `/admin`:

```bash
cp .env.example .env
```

Set `ADMIN_PASSWORD` and `ADMIN_SESSION_SECRET` in `.env` to long random values. Do not commit `.env`. The sqlite file is created at `data/signups.sqlite` and is gitignored.

```bash
npm install
npm run dev
```

The dev server listens on port **47291**. Open `http://127.0.0.1:47291/`. Sign-ups are `POST /api/signups`. The admin list is `http://127.0.0.1:47291/admin`.

To serve a production build with the same API:

```bash
npm run build
npm start
```

### Env vars

| Name | Local sqlite | Hosted Supabase |
| --- | --- | --- |
| `DATA_DRIVER` | `sqlite` (default) | `supabase` |
| `SQLITE_PATH` | `data/signups.sqlite` | unused |
| `ADMIN_PASSWORD` | required for `/admin` | required for `/admin` unless you replace this login |
| `ADMIN_SESSION_SECRET` | required, long random string | required, long random string |
| `SUPABASE_URL` | unused | project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | unused | server only, never in the browser |
| `TRUST_PROXY` | leave empty | `1` only behind a proxy that sets `X-Forwarded-For` |
| `PORT` | optional, default `47291` | optional |

### Switch to Supabase

1. Create a Supabase project.
2. Run `supabase/migrations/001_signups.sql` in the SQL editor. It creates `public.signups` and turns on row-level security. The `anon` role may insert and may not read. There is no public select policy.
3. Set `DATA_DRIVER=supabase`, `SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY` on the server. The Node process uses the service role, which bypasses row-level security, so admin reads stay on the server.
4. Restart with `npm start`.

A pure static host (a `dist/` upload with no Node process) will not store sign-ups. Build that upload with `VITE_STATIC_MODE=true` so the forms open an email instead of posting to `/api/signups`. The pages still render, and the email and text links still work.

You need Node.js 22 or newer. `npm run dev` and `npm start` pass `--experimental-sqlite` so the local database driver can load.

A static upload of `dist/` still serves the pages, but it does not store sign-ups. Use `npm start` (or another host that runs that Node process) when the database should be live.

## Comments

The homepage Comments section sits after the Union Hall network and before the Store. Approved comments are the list in `public/comments.json`. The page shows that file. It does not publish a visitor's comment by itself.

On GitHub Pages the comment form opens a prefilled email to Stum@ComputerDevelopersUnion.com. Stum reads the email and, if the comment should appear, adds it to `public/comments.json` and publishes the site again. No comment account or API key is required for this path.

To add an approved comment, append an object to `comments` in `public/comments.json`:

```json
{
  "name": "Visitor name",
  "body": "The comment text."
}
```

Use `"label": "Possible example"` only when the note should be marked as an example. The first comment on the page is Stum's possible example of Hall ownership. Keep a matching copy of that first comment in `index.html` so it still shows if the JSON file cannot load.

## Deploy on GitHub Pages

Pushes to `main` run `.github/workflows/pages.yml`. That workflow builds with:

- `VITE_STATIC_MODE=true` — "Get on the list" and "Join the Union Band" open a prefilled email to Stum@ComputerDevelopersUnion.com. Nothing is stored, and the page does not say the sign-up was saved. `/admin` says the list is only on the full hosted version.
- `VITE_BASE_PATH=/` — scripts, styles, images, and the QR code load at `https://computerdevelopersunion.com/`. `public/CNAME` contains `computerdevelopersunion.com`.

Use `VITE_BASE_PATH=/cdu-site/` only if the site is served from `https://unionchips.github.io/cdu-site/` again.

Leave both variables unset for `npm run build` and `npm start`. That build keeps relative URLs and the server-backed forms.

## Deploy on Vercel

Vercel is the simpler choice if DNS stays at GoDaddy and Google Workspace mail has to keep working. An apex domain (`computerdevelopersunion.com`) can point at Vercel with an **A record**. You do not change nameservers, so the existing mail records stay where they are.

1. Push this repo to GitHub (or another Git host Vercel can read).
2. In Vercel, choose **Add New… → Project** and import the repo.
3. Confirm the settings Vercel detects:
   - Framework preset: **Vite**
   - Build command: `npm run build`
   - Output directory: `dist`
   - Install command: `npm install`
4. Deploy. There are no environment variables.
5. Open the project’s **Settings → Domains**.
6. Add `computerdevelopersunion.com`. When Vercel offers to add `www` as well, accept that.
7. Leave the page open. It shows the exact **A** value for the apex and the exact **CNAME** value for `www`. Copy those. They are per project.
   - The apex A record is often `76.76.21.21`. Newer projects are sometimes given a different address, such as `216.198.79.1`. Use the address on the Vercel screen, not a copy from an old blog.
   - The `www` CNAME is a hostname Vercel assigns to this project (it ends in something like `vercel-dns.com`). Use that hostname. Older docs mention `cname.vercel-dns.com`; prefer whatever Vercel prints for this project.
8. Add those two records at GoDaddy, using only the steps in [Point the GoDaddy domain](#point-the-godaddy-domain). Do not switch the domain’s nameservers to Vercel.
9. Back in Vercel, refresh the domain until it reads as a valid configuration. Vercel will issue HTTPS.
10. In **Settings → Domains**, set the apex as the primary domain and redirect `www` to it (or the other way around). Add both names so either URL works.

`vercel.json` in this repo adds a few security headers and a long cache for the hashed files in `/assets`. No other Vercel config is required.

## Deploy on Cloudflare Pages

1. In the Cloudflare dashboard, go to **Workers & Pages → Create → Pages → Connect to Git**.
2. Pick this repo and set:
   - Production branch: `main` (or whichever branch you deploy)
   - Build command: `npm run build`
   - Build output directory: `dist`
3. Save and deploy. The first URL will be `https://<project>.pages.dev`.
4. Open the project → **Custom domains → Set up a custom domain**.

How the domain connects depends on whether you are willing to move DNS.

**Keep DNS at GoDaddy (mail records stay put).** Cloudflare Pages will serve a **subdomain** this way, not the naked apex. Add `www.computerdevelopersunion.com` in the Pages custom-domain screen, then at GoDaddy add only this record:

| Type | Name | Value |
| --- | --- | --- |
| CNAME | `www` | `<project>.pages.dev` |

`<project>.pages.dev` is the hostname Pages gave the project. Add the domain inside the Pages dashboard **before** you rely on the CNAME. A CNAME that was never registered on the project returns errors.

The naked name `computerdevelopersunion.com` cannot be a CNAME at GoDaddy, and Cloudflare does not publish an A-record IP for Pages. To send apex visitors to the site without moving nameservers, turn on **GoDaddy domain forwarding** from the apex to `https://www.computerdevelopersunion.com` (permanent, 301). Forwarding replaces the apex **website** address. After you save it, check that the MX records and the SPF TXT record are still exactly what they were. If forwarding edited or deleted them, put the previous values back.

**Move nameservers to Cloudflare (apex works directly; easy to break mail if you rush).** Pages can serve `computerdevelopersunion.com` itself only when the domain is a Cloudflare DNS zone. That means changing nameservers at GoDaddy. A nameserver change stops using the GoDaddy zone entirely. Google Workspace keeps working only if every mail record is recreated at Cloudflare **first**, copied exactly: MX, SPF TXT, DKIM (`google._domainkey`), DMARC (`_dmarc`), and any Google site-verification TXT. Do this only if you are ready to copy the whole zone. The A/CNAME path above does not require it.

The file `public/_headers` is copied into `dist/` and tells Cloudflare Pages which security headers to send.

## Point the GoDaddy domain

Do this at the registrar that currently answers DNS for the domain. If that is GoDaddy, the records live under the domain’s DNS page, not in the website builder.

**Leave Google Workspace mail alone.** Website hosting and email are different records. You are changing only the records that point the **website** at Vercel or Cloudflare Pages.

Before you edit anything, export or screenshot the full DNS list.

Do **not** edit, delete, or replace:

- **MX** records. Google Workspace is often a single MX, `smtp.google.com` (priority 1). Older setups use the five-host set that starts with `aspmx.l.google.com`. Keep whichever set is already there. Do not mix the two, and do not delete them.
- **TXT** records, including:
  - SPF, the TXT whose value starts with `v=spf1` (usually `v=spf1 include:_spf.google.com ~all`)
  - Google site verification (`google-site-verification=...`)
  - DMARC, the TXT on `_dmarc`
- **DKIM**, a TXT or CNAME named `google._domainkey` (and any other `._domainkey` name)
- Nameservers. Leave them on GoDaddy unless you have already copied every record above to the new DNS host.
- Any record whose name is not `@` and not `www` (mail hosts, verification names, and anything you do not recognize)

You **may** change only the website records:

- **A** and **AAAA** records for `@` (the naked domain) that point at parking, forwarding, or an old host
- The **CNAME** or **A** record for `www`, if it points at an old website

A record for `mail`, `webmail`, or similar is not a website record. Leave it.

Vercel sometimes asks you to **add** a new TXT record (often at `_vercel`) to prove you control the domain. Adding a new TXT is fine. Do not paste that value into the existing SPF record, and do not create a second TXT that starts with `v=spf1`. A domain should have one SPF record.

### GoDaddy clicks

Labels move around. Look for **DNS**, **DNS Records**, or **Manage DNS** on the domain. You want the list of records, not a product that offers to “connect” the domain for you. If a wizard wants to change nameservers, cancel it and edit the A or CNAME row yourself.

For Vercel, the finished website rows look like this. Values come from your Vercel domain screen:

| Type | Name | Value | TTL |
| --- | --- | --- | --- |
| A | `@` | the IPv4 address Vercel shows | default / 1 hour |
| CNAME | `www` | the hostname Vercel shows | default / 1 hour |

In the name field, enter `@` or `www` only. GoDaddy appends `computerdevelopersunion.com`. If an AAAA record for `@` or `www` points somewhere else, remove that AAAA so it does not send visitors to the old host. Do not add an AAAA unless Vercel lists one. Vercel’s own docs note that custom domains are not served over IPv6, and a leftover AAAA to another server will fight the new A record.

For Cloudflare Pages with DNS left at GoDaddy, the only website row you add by hand is:

| Type | Name | Value |
| --- | --- | --- |
| CNAME | `www` | `<project>.pages.dev` |

Then use GoDaddy’s forwarding control for the apex, as described above. Do not also point `@` at a guessed Cloudflare IP. Pages does not give you one.

### Check that mail did not move

From a terminal, before and after the DNS edit:

```bash
dig MX computerdevelopersunion.com +short
dig TXT computerdevelopersunion.com +short
```

The MX lines should be identical afterward. The TXT answer should still include the same `v=spf1` record. Send a test message to and from a Workspace mailbox once the website is up.

DNS can take from a few minutes to a day to be visible everywhere. HTTPS on Vercel or Cloudflare Pages turns on after the host can see the new records.
