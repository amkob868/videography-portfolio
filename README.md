# Videography Portfolio

**Live site:** https://hyperreal-media.com

A personal videography / cinematography portfolio: React + TypeScript + Vite on the front end,
deployed to AWS as a fully serverless, usage-billed stack (S3 + CloudFront + API Gateway +
Lambda + SES) defined with the AWS CDK.

```
npm install          # frontend deps
npm run dev          # http://localhost:5173

npm run infra:install
npm run infra:bootstrap   # once per AWS account
npm run deploy:infra      # create/update AWS resources
npm run deploy:site       # build + upload site + invalidate CloudFront
npm run upload:media      # sync ./media to the media bucket (never deletes)
```

---

## Contents

1. [Architecture](#1-architecture)
2. [Local development](#2-local-development)
3. [Adding a portfolio project](#3-adding-a-portfolio-project)
4. [Adding an MP4 (and other media)](#4-adding-an-mp4-and-other-media)
5. [Uploading media to S3](#5-uploading-media-to-s3)
6. [Deploying the website](#6-deploying-the-website)
7. [How CloudFront is set up](#7-how-cloudfront-is-set-up)
8. [Custom domain](#8-custom-domain)
9. [Route 53](#9-route-53)
10. [Contact form email (SES)](#10-contact-form-email-ses)
11. [AWS services and estimated cost](#11-aws-services-and-estimated-cost)
12. [Tearing the infrastructure down](#12-tearing-the-infrastructure-down)
13. [What to commit to Git](#13-what-to-commit-to-git)
14. [Customising the site](#14-customising-the-site)
15. [Scripts reference](#15-scripts-reference)

---

## 1. Architecture

```
                         ┌──────────────────────────────────────────────┐
  browser ── HTTPS ────▶ │ CloudFront distribution                      │
                         │  default behaviour  ─OAC─▶ website S3 bucket │  (build output, private)
                         │  /media/*           ─OAC─▶ media S3 bucket   │  (MP4s + images, private)
                         └──────────────────────────────────────────────┘
  browser ── POST /contact ─▶ API Gateway (HTTP API) ─▶ Lambda ─▶ Amazon SES ─▶ your inbox
```

- **Two private S3 buckets.** The website bucket holds the Vite build. The media bucket holds
  videos, posters and stills so you can update footage without redeploying the app. S3 Block
  Public Access is on for both; only CloudFront (via Origin Access Control) can read objects.
- **One CloudFront distribution** serves both, forces HTTPS, compresses site assets, and uses
  two tiny CloudFront Functions: one rewrites SPA routes (`/work/foo`) to `/index.html`, the other
  strips the `/media` prefix so bucket keys match your local `media/` folder.
- **Contact form** is API Gateway → Lambda (Node 22, ARM) → SES. Nothing runs between requests.
- **Optional custom domain** adds an ACM certificate (us-east-1) and Route 53 alias records.

### Repository layout

```
src/
  components/    Nav, Footer, VideoPlayer, ProjectCard, ProjectOverlay, ContactForm, ui/
  sections/      Intro, SelectedWork, Reel, Services, About, Contact  (home page sections)
  pages/         Home
  data/          site.ts (identity), projects.ts (portfolio), services.ts, contact.ts, types.ts
  hooks/         useInView, useScrolled, useReducedMotion, useLockBodyScroll, useFocusTrap
  lib/           media.ts (mediaUrl), router.ts (tiny history router), contact-api.ts
  styles/        tokens.css (design tokens), base.css, utilities.css
  assets/fonts/  self-hosted Instrument Sans + Instrument Serif (OFL)
  assets/brand/  logo SVGs used by the site (generated from brand/logo)
vite/            Vite plugins: local /media server, SEO head injection, sitemap + robots
public/          favicon, og-image (copied into the build as-is)
media/           local media library ↔ media S3 bucket (large files gitignored)
infra/           AWS CDK app (TypeScript) + Lambda source + CloudFront Functions
scripts/         deploy-site.mjs, upload-media.mjs, generate-placeholders.mjs
```

### Front-end notes

- No router or animation library: a 60-line history router (`src/lib/router.ts`) handles `/` and
  `/work/<slug>`; the only motion is CSS hover transitions.
- Project details open as a full-screen overlay at `/work/<slug>`: deep-linkable, back-button
  friendly, focus-trapped, Escape to close, background made `inert`.
- `VideoPlayer` loads nothing until it is near the viewport (then metadata only), never autoplays
  audio, shows a poster + play control, supports `<track>` captions, and degrades to
  "Video coming soon" when a file is missing.

---

## 2. Local development

Requirements: Node.js ≥ 20.12, npm, and (for AWS work) AWS CLI v2 with credentials configured.

```bash
npm install
cp .env.example .env      # optional for local dev; needed before deploying
npm run dev               # Vite dev server on http://localhost:5173
```

Useful commands:

| Command                | What it does                                        |
| ---------------------- | --------------------------------------------------- |
| `npm run dev`          | dev server with HMR; serves `./media` at `/media/*` |
| `npm run build`        | typecheck + production build into `dist/`           |
| `npm run preview`      | serve `dist/` locally (also serves `./media`)       |
| `npm run check`        | typecheck + ESLint + Prettier check                 |
| `npm run lint:fix`     | auto-fix lint issues                                |
| `npm run format`       | Prettier write                                      |
| `npm run placeholders` | regenerate the SVG placeholder posters              |

Missing MP4s are fine locally: players show the poster with a "video coming soon" note. To play the _real_ CloudFront-hosted videos during development,
set `VITE_MEDIA_BASE_URL=https://<your-cloudfront-domain>` in `.env`.

---

## 3. Adding a portfolio project

Projects live in **`src/data/projects.ts`**. Add an object to the array (order = grid order):

```ts
{
  title: 'Night Market',
  slug: 'night-market',            // becomes /work/night-market
  category: 'Commercial',          // one of the categories in src/data/types.ts
  client: 'Some Brand',            // optional
  year: 2026,                      // optional
  thumbnail: 'night-market.jpg',   // 16:9 poster in ./media
  video: 'night-market.mp4',       // main MP4 in ./media (omit while pending)
  loop: 'loops/night-market.mp4', // optional muted loop that plays in the grid (see below)
  description: 'One or two short paragraphs.\n\nBlank line = new paragraph.',
  credits: { Director: 'Alex', Colorist: 'Alex' },
  tracks: [{ src: 'captions/night-market.en.vtt', srcLang: 'en', label: 'English' }],
  stills: [{ src: 'stills/night-market-01.jpg', alt: 'Vendor under string lights' }],
  additionalVideos: [{ title: 'Director’s cut', src: 'night-market-long.mp4' }],
  featured: true,                  // false hides it from the home grid (still reachable by URL)
}
```

### Grid loops

Tiles in the work grid can play a short muted loop whenever they are on screen (like a GIF, but a
real video: far smaller and sharper). Cut one from the full video on macOS with:

```bash
npm run loop -- media/night-market.mp4 --start 12 --duration 6     # → media/loops/night-market.mp4
```

Then add `loop: 'loops/night-market.mp4'` to the project and run `npm run upload:media`. Loops
are 540p, silent, 5–8 seconds and a few MB each; they only download when the tile is near the
viewport, pause off screen, and are skipped entirely for visitors with reduced-motion or
data-saver settings. Pick a moment with movement and no hard cuts.

The categories (`Live Music`, `Music Video`, `Wedding`, `Commercial`, `Real Estate`, `Drone`,
`Cinematic`) and their labels are defined in `src/data/types.ts`. Filters in the grid only show
categories that have at least one project. The sitemap picks up new slugs automatically.

---

## 4. Adding an MP4 (and other media)

1. Export the video (H.264 MP4, AAC audio, `-movflags +faststart` so playback starts before the
   download finishes). 1080p at ~8–12 Mbps is a good web target; 4K is fine but large.
2. Drop it in `./media/`, e.g. `media/night-market.mp4`, plus a 16:9 poster `media/night-market.jpg`.
3. Reference it by path in `projects.ts` (`video: 'night-market.mp4'`). Paths are relative to
   `media/`; subfolders are fine (`stills/…`, `captions/…`).
4. Run `npm run posters` to generate AVIF/WebP variants of the poster at four widths (the grid
   serves the smallest one that fits, which is what keeps the home page fast).
5. `npm run dev` plays it locally straight away. `npm run upload:media` publishes it.

Special files (paths configurable in `src/data/site.ts`):

| File                  | Used by                                                      |
| --------------------- | ------------------------------------------------------------ |
| `media/hero-reel.mp4` | hero background loop (muted; keep small, ~5–10 MB, no audio) |
| `media/demo-reel.mp4` | the Reel section player                                      |
| `media/portrait.jpg`  | About section (4:5) — update `site.media.portrait`           |
| `public/og-image.jpg` | social share image (1200×630) — part of the site build       |

Large media never goes into Git (see `.gitignore`). Only `media/placeholders/*.svg` is committed.

---

## 5. Uploading media to S3

```bash
npm run upload:media                  # sync ./media → media bucket (adds/updates only)
npm run upload:media -- --dry-run     # preview
npm run upload:media -- --invalidate  # also purge CloudFront's /media/* cache
```

- Uses `aws s3 sync` (multipart upload handles multi-GB files, only changed files transfer).
- **Never deletes** from the bucket. Remove files in the S3 console or with
  `aws s3 rm s3://<media-bucket>/<key>` if you really want to.
- Objects get `Cache-Control: public, max-age=86400` (1 day), so a **replaced** file with the same
  name reaches everyone within a day on its own. Run with `--invalidate` to make it immediate:
  the script invalidates exactly the files it uploaded (CloudFront caches media under the key
  without the `/media` prefix, which the script accounts for).
- Requires `infra/cdk-outputs.json`, which `npm run deploy:infra` writes.

---

## 6. Deploying the website

### First time

```bash
# 1. Confirm which AWS account you're about to use
aws sts get-caller-identity

# 2. Configure
cp .env.example .env    # set AWS_REGION, STACK_PREFIX, CONTACT_*_EMAIL, optionally DOMAIN_NAME

# 3. Install CDK deps and bootstrap the account (once; creates a small S3 bucket + IAM roles
#    in us-west-2 and us-east-1 — no ongoing cost)
npm run infra:install
npm run infra:bootstrap

# 4. Create the AWS resources (CloudFront takes ~5 minutes the first time)
npm run infra:diff      # optional: review what will be created
npm run deploy:infra    # writes infra/cdk-outputs.json with bucket names, URLs, etc.

# 5. Publish the site and media
npm run deploy:site
npm run upload:media
```

The site is now live at the `SiteUrl` output (`https://dxxxxxxxx.cloudfront.net`). Put that
URL in `.env` as `VITE_SITE_URL` (used for canonical/OG/sitemap) and run `deploy:site` again.

### Every subsequent deploy

```bash
npm run deploy:site      # code/content changes
npm run upload:media     # new footage
npm run deploy:infra     # only when infra/ or .env infra settings change
```

`deploy:site` does four things: builds (`VITE_CONTACT_API_URL` and `VITE_SITE_URL` are filled
from stack outputs if not set in `.env`), syncs `dist/assets` with
`Cache-Control: public, max-age=31536000, immutable`, syncs everything else with
`max-age=0, must-revalidate`, then invalidates `/*` on CloudFront. It only ever touches the
website bucket and refuses to run if that bucket name equals the media bucket name.

---

## 7. How CloudFront is set up

| Concern          | Configuration                                                                                                                                                               |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Origins          | Both S3 buckets via **Origin Access Control** (SigV4). Bucket policies allow `s3:GetObject` only to this distribution's ARN. No OAI, no public ACLs.                        |
| HTTPS            | `redirect-to-https`, HTTP/2 + HTTP/3, TLS 1.2 minimum (with a custom certificate).                                                                                          |
| SPA routing      | CloudFront Function on the default behaviour rewrites extensionless URIs (`/work/foo`) to `/index.html`. S3 never sees a missing key, so no 403 hack.                       |
| Media routing    | `/media/*` behaviour → media bucket, with a CloudFront Function stripping `/media` so `s3://bucket/concert.mp4` ⇔ `/media/concert.mp4`.                                     |
| Range requests   | CloudFront forwards `Range` to S3 natively; seeking works. Compression is off for `/media/*` (video is already compressed and compression breaks ranges).                   |
| Caching (site)   | `CachingOptimized` policy honours per-object `Cache-Control` set by `deploy:site`: assets 1 year immutable, `index.html` revalidated. Deploy invalidates `/*`.              |
| Caching (media)  | Custom policy: default TTL 30 days, max 1 year, no query strings/cookies/headers in the cache key.                                                                          |
| Security headers | HSTS (1 year, preload), `X-Content-Type-Options`, `X-Frame-Options: DENY`, Referrer-Policy, Permissions-Policy, and a CSP that allows only self + the API Gateway endpoint. |
| CORS (media)     | Bucket CORS + `CORS-S3Origin` origin request policy + CORS response headers, so media plays from other origins (local dev, future embeds).                                  |
| Price class      | `PriceClass_100` (North America + Europe edges): cheapest, fine for a US portfolio.                                                                                         |

If you ever load media from a different origin in production (`VITE_MEDIA_BASE_URL`), add that
origin to `media-src`/`img-src` in the CSP in `infra/lib/site-stack.ts`.

---

## 8. Custom domain

The site works first on the CloudFront domain. When you own a domain:

1. Create a **public hosted zone** for it in Route 53 (or transfer DNS there) and point your
   registrar's nameservers at the zone's NS records.
2. In `.env`:
   ```
   DOMAIN_NAME=alexexample.com
   INCLUDE_WWW=true            # also serves www.alexexample.com
   # HOSTED_ZONE_ID=Z0123…     # optional; skips the Route 53 lookup at synth time
   VITE_SITE_URL=https://alexexample.com
   ```
3. Bootstrap `us-east-1` if you skipped it (`npm run infra:bootstrap` does both regions).
4. `npm run deploy:infra`, then `npm run deploy:site` (to bake the new `VITE_SITE_URL`).

What happens: a third stack, `<prefix>-certificate`, creates an ACM certificate **in us-east-1**
(CloudFront only accepts certificates from that region) covering the apex and `www`, validated
automatically through DNS records written to your hosted zone. The site stack references the
certificate through a CDK cross-region reference, adds both names as CloudFront alternate domain
names, and creates the alias records. The contact API's CORS allow-list and the CSP are updated
to include the new origins.

Certificate validation waits for DNS to propagate; the first deploy with a domain can take
10–30 minutes. Removing `DOMAIN_NAME` later and redeploying reverts to the CloudFront domain
and deletes the certificate stack (`cdk destroy <prefix>-certificate`).

---

## 9. Route 53

The CDK app needs the hosted zone to (a) validate the certificate and (b) create alias records.
It finds it in one of two ways:

- **Lookup (default):** `HostedZone.fromLookup` queries Route 53 during `cdk synth` for the zone
  named `DOMAIN_NAME`. This requires credentials at synth time and caches the result in
  `infra/cdk.context.json` (safe to commit).
- **Explicit:** set `HOSTED_ZONE_ID` in `.env` to skip the lookup.

Records created (per name, apex and `www`): an `A` alias and an `AAAA` alias to the distribution.
Alias records to CloudFront are free; the hosted zone itself is $0.50/month.

---

## 10. Contact form email (SES)

The form posts to `POST <ContactApiUrl>/contact`. The Lambda validates and normalises every
field, enforces length limits, rejects unknown option values, silently accepts honeypot
submissions (returns success without sending), and emails you through SES with the visitor's
address as `Reply-To`. Nothing about the AWS setup is ever returned to the browser.

### Setup

1. In the **SES console for `AWS_REGION`** (us-west-2), create a verified identity:
   - **Email address** (quickest): verify the address you'll send from and receive at, or
   - **Domain** (nicer): verify your domain (add the DKIM CNAMEs to Route 53), then any
     address on that domain can send.
2. New SES accounts are in the **sandbox**: you can only send _to_ verified addresses. For a
   contact form that only emails you, that's fine as long as `CONTACT_TO_EMAIL` is verified. To
   send to arbitrary addresses you'd request production access, but this form doesn't need it.
3. In `.env`:
   ```
   CONTACT_TO_EMAIL=you@example.com         # where submissions go
   CONTACT_FROM_EMAIL=you@example.com       # verified identity (may equal TO)
   CONTACT_EXTRA_ORIGINS=http://localhost:5173
   ```
4. `npm run deploy:infra` then `npm run deploy:site` (bakes `VITE_CONTACT_API_URL`).

### Behaviour when not configured

- No `VITE_CONTACT_API_URL` in the build → the form shows a "Prefer email?" link and reports
  "not connected yet" on submit, with your email address as the fallback.
- API deployed but no `CONTACT_*_EMAIL` → Lambda replies `503` with a friendly message; the form
  shows it plus the mailto fallback. The rest of the site is unaffected.

### Security

- IAM: the Lambda may call **only** `ses:SendEmail`, only on the identity ARNs for
  `CONTACT_FROM_EMAIL` and its domain, only when `ses:FromAddress` equals that address and the
  recipient equals `CONTACT_TO_EMAIL`. Logs are retained 30 days.
- CORS: API Gateway allows only the site origins (CloudFront domain, custom domain(s)) plus
  `CONTACT_EXTRA_ORIGINS`. The Lambda also checks the `Origin` header itself.
- Throttling: 5 requests/second, burst 10, at the API stage.
- Body limit 20 KB, JSON only, no HTML in the plain-text part, HTML part is escaped.

To keep the client and server option lists in sync, the Lambda imports `src/data/contact.ts`
directly (bundled by esbuild at deploy time).

---

## 11. AWS services and estimated cost

Everything is usage-based; there are no servers, NAT gateways, or databases.

| Service              | Purpose                          | Typical monthly cost for a portfolio                                     |
| -------------------- | -------------------------------- | ------------------------------------------------------------------------ |
| S3 (2 buckets)       | site build; videos/images        | $0.023/GB stored. 20 GB of video ≈ $0.46                                 |
| CloudFront           | CDN, HTTPS, caching              | Free tier: 1 TB egress + 10 M requests/month, always. Beyond: ~$0.085/GB |
| CloudFront Functions | SPA + media URL rewrites         | Free tier 2 M invocations/month; then $0.10 per million                  |
| ACM                  | TLS certificate                  | Free                                                                     |
| Route 53             | hosted zone + alias records      | $0.50/month per hosted zone (only with a custom domain)                  |
| API Gateway HTTP API | contact endpoint                 | $1.00 per million requests → effectively $0                              |
| Lambda               | contact handler                  | Free tier 1 M requests/month → $0                                        |
| SES                  | outbound email                   | $0.10 per 1,000 emails → effectively $0                                  |
| CloudWatch Logs      | Lambda logs (30-day retention)   | Cents                                                                    |
| CDK bootstrap        | one S3 bucket + roles per region | ~$0 (empty bucket)                                                       |

Realistic total: **under $1–2/month** without a domain, **~$1.50–3/month** with one, until the
site gets serious traffic (CloudFront's free 1 TB/month covers roughly 100,000 full plays of a
10 MB video). Watch storage: 4K masters add up; upload web-encoded files.

---

## 12. Tearing the infrastructure down

```bash
npm run destroy:infra        # cdk destroy --all (asks for confirmation)
```

What is removed and what is kept:

- **Website bucket:** emptied and deleted automatically (it only holds build output).
- **Media bucket: kept** (`RemovalPolicy.RETAIN`). Your footage is never deleted by a stack
  operation. To remove it for good, empty it and delete it yourself in the S3 console or:
  `aws s3 rb s3://<media-bucket> --force`.
- CloudFront distribution, functions, policies, API, Lambda, log group, IAM roles: deleted.
- Certificate stack (if any) and Route 53 alias records: deleted; the hosted zone itself is kept.
- CDK bootstrap resources (`CDKToolkit` stack) stay; delete that stack manually if you leave AWS.
- `infra/cdk-outputs.json` becomes stale; delete it.

To tear down just one stack: `cd infra && npx cdk destroy <prefix>-contact`.

---

## 13. What to commit to Git

**Commit**

- `src/`, `public/`, `vite/`, `scripts/`, `infra/bin`, `infra/lib`, `infra/lambda`,
  `infra/cloudfront`, `infra/cdk.json`, `infra/tsconfig.json`
- `package.json`, `package-lock.json`, `infra/package.json`, `infra/package-lock.json`
- `.env.example`, `.gitignore`, lint/format configs, `README.md`
- `media/placeholders/*.svg` and `media/README.md`
- `infra/cdk.context.json` if it appears (cached hosted-zone lookup; contains no secrets)

**Never commit** (already in `.gitignore`)

- `.env` and any `.env.*` (may contain emails, domain, account-specific values)
- `node_modules/`, `dist/`, `infra/cdk.out/`
- `infra/cdk-outputs.json` (bucket names + distribution id; not secret, but environment-specific)
- `media/**/*.mp4|mov|jpg|png|…` — large binaries belong in S3, not Git
- AWS credentials of any kind. The project uses the AWS CLI credential chain; nothing in the
  repo or the frontend bundle ever contains keys. `VITE_*` values are public by design.

---

## 14. Customising the site

| What                                                                                      | Where                                                        |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Name, role, location, email, social links, page title/description, share image, reel year | `src/data/site.ts`                                           |
| Projects                                                                                  | `src/data/projects.ts`                                       |
| Categories and labels                                                                     | `src/data/types.ts`                                          |
| Services list                                                                             | `src/data/services.ts`                                       |
| Contact form options                                                                      | `src/data/contact.ts` (shared with the Lambda)               |
| Bio copy                                                                                  | `src/sections/About/About.tsx`                               |
| Hero text                                                                                 | `src/sections/Hero/Hero.tsx` (reads `site.ts`)               |
| Colours, type scale, spacing                                                              | `src/styles/tokens.css`                                      |
| Fonts                                                                                     | `src/styles/base.css` + `src/assets/fonts/`                  |
| Placeholder posters                                                                       | `scripts/generate-placeholders.mjs` → `npm run placeholders` |
| Section order                                                                             | `src/pages/Home.tsx`                                         |

Structured data (`Person` + `WebSite` JSON-LD), Open Graph and Twitter tags are generated from
`site.ts` by `vite/seo-plugin.ts`; `sitemap.xml` and `robots.txt` by `vite/sitemap-plugin.ts`.

---

## 15. Scripts reference

| Script                    | Description                                                       |
| ------------------------- | ----------------------------------------------------------------- |
| `npm run dev`             | Vite dev server                                                   |
| `npm run build`           | Typecheck + production build                                      |
| `npm run preview`         | Serve the production build locally                                |
| `npm run check`           | Typecheck, lint, format check (frontend, plugins, scripts, infra) |
| `npm run infra:install`   | `npm install` inside `infra/`                                     |
| `npm run infra:bootstrap` | CDK bootstrap in `AWS_REGION` and `us-east-1`                     |
| `npm run infra:synth`     | Synthesize CloudFormation templates without deploying             |
| `npm run infra:diff`      | Show what `deploy:infra` would change                             |
| `npm run deploy:infra`    | Deploy all stacks; writes `infra/cdk-outputs.json`                |
| `npm run deploy:site`     | Build, upload to the website bucket, invalidate CloudFront        |
| `npm run upload:media`    | Sync `./media` to the media bucket (`--dry-run`, `--invalidate`)  |
| `npm run destroy:infra`   | Delete the stacks (media bucket is retained)                      |

All AWS commands use your existing AWS CLI credential chain. Set `AWS_PROFILE` in `.env` or the
shell to pick a named profile. Region defaults to `us-west-2`; the certificate always uses
`us-east-1`.
