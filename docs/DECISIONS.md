# Architecture decision records

One entry per non-obvious choice. Newest at the bottom. Status is `accepted`, `superseded by D-xxx`, or `rejected`.
Format: context (the situation), decision (what we do), consequences (what it costs or enables).

---

## D-001 · Astro with hybrid rendering on Cloudflare Workers static assets

- **Date:** 2026-11-11 · **Status:** accepted
- **Context:** Requests for static files on Workers are free and unlimited; Worker code requests are capped at 100,000/day and 10 ms CPU on the free plan. AdSense reviewers and Googlebot favour fast, plain HTML.
- **Decision:** Astro with `output: 'static'` by default. Editorial pages, listings, legal pages and feeds are pre-rendered. Only community posts, search, write/submit, admin, auth and API routes opt into on-demand rendering with `export const prerender = false`.
- **Consequences:** Most traffic never counts against the daily limit. Editorial publishing requires a rebuild (about one minute via Workers Builds). Community pages need edge caching to stay cheap.

## D-002 · Custom Worker entry (`src/worker.ts`) wrapping Astro's handler

- **Date:** 2026-11-11 · **Status:** accepted
- **Context:** Cloudflare Workflows classes and cron handlers must be exported from the Worker's `main` module. The adapter's default entry exports only `{ fetch }`.
- **Decision:** `wrangler.jsonc` points `main` at `src/worker.ts`, which re-exports Astro's `handle` as `fetch`, adds a `scheduled` handler, and exports the `ModeratePost` Workflow class.
- **Consequences:** One Worker hosts the site, the cron job and the moderation pipeline. Astro's request handling is unchanged. The adapter already strips `workflows`/`triggers` from its internal prerender worker config, so this is a supported shape.

## D-003 · Prerender in Node, not workerd

- **Date:** 2026-11-11 · **Status:** accepted
- **Context:** With the default `prerenderEnvironment: 'workerd'`, `astro build` starts a Cloudflare remote session because the Workers AI binding has no local emulator. That fails without a logged-in account or `CLOUDFLARE_API_TOKEN`.
- **Decision:** `prerenderEnvironment: 'node'` in the adapter options. Static pages never use bindings, so nothing is lost.
- **Consequences:** Builds work anywhere, including CI, without Cloudflare credentials. `npm run dev` and `npm run preview` still proxy the AI binding to Cloudflare and therefore need `npx wrangler login` once.

## D-004 · Workers AI model id lives in the `settings` table with an env fallback

- **Date:** 2026-11-11 · **Status:** accepted (rejects the suggestion to hard-code `@cf/meta/llama-3.1-8b-instruct` in an env var)
- **Context:** Cloudflare retires models with notice; Llama 3.1 8B and Llama 3.2 1B/3B are scheduled for deprecation on 20 Nov 2026. Changing an env var still requires a deploy; the admin should be able to swap models instantly.
- **Decision:** Read `ai_quality_model` from D1 `settings` (cached in KV), falling back to `AI_MODEL_DEFAULT` from `wrangler.jsonc` (`@cf/openai/gpt-oss-20b`). Safety fallback model: `@cf/meta/llama-guard-3-8b`.
- **Consequences:** A model swap is an admin-page edit plus a fixture run. The deprecated Llama 3.1 8B is never the default.

## D-005 · Store Tiptap JSON *and* pre-rendered HTML

- **Date:** 2026-11-11 · **Status:** accepted (partial adoption of the "JSON only, use `json_extract`" suggestion)
- **Context:** D1 (SQLite) supports JSON functions. Rendering JSON to HTML per request would consume most of the 10 ms CPU budget and defeat caching.
- **Decision:** `posts.body_json` is the editable source of truth; `posts.body_html` is rendered once on save with Tiptap's `generateHTML` and sanitised. `json_extract` is used only for cheap lookups (first image, headings, word count).
- **Consequences:** Slightly larger rows; zero rendering cost at read time; the editor always reloads exact state.

## D-006 · Denormalised counters plus a per-day `post_stats` table

- **Date:** 2026-11-11 · **Status:** accepted (extends the "add count columns" suggestion)
- **Context:** Top 10 lists must be Daily, Monthly and Yearly; a single lifetime counter cannot provide that. D1 allows 100K writes/day.
- **Decision:** `posts.views_count / raises_count / comments_count` for display; `post_stats(post_id, day, views, raises, comments)` for time windows; hourly cron writes the three Top 10 lists to KV. Views are counted by a beacon after 10 s on page, sampled 1 in 5 above 20,000 views/day.
- **Consequences:** The Top page costs one KV read. Write volume stays well under the free limit.

## D-007 · Raises and comments never purge the cached article

- **Date:** 2026-11-11 · **Status:** accepted (modifies the "re-render on edit/comment/raise" suggestion)
- **Context:** Purging on every clap would re-render popular posts constantly.
- **Decision:** Community article HTML is edge-cached and purged only on edit. The comment list is an Astro server island (uncached); the raise count is fetched by a small JSON call from the `RaiseButton` island.
- **Consequences:** Fresh comments and counts with stable cache hit rates.

## D-008 · Preact for all interactive islands, including the editor

- **Date:** 2026-11-11 · **Status:** accepted
- **Context:** Interactive parts are small (raise button, comment form, report button) plus the Tiptap editor. React would add about 40 KB; Preact adds about 3 KB and runs Tiptap's React bindings through `preact/compat`.
- **Decision:** `@astrojs/preact`; islands live in `src/islands/`; everything else is plain Astro HTML.
- **Consequences:** Minimal JavaScript on article pages, which protects Core Web Vitals.

## D-009 · Social share images generated at build time

- **Date:** 2026-11-11 · **Status:** accepted (modifies the "dynamic `/og/[slug].png` with `@vercel/og`" suggestion)
- **Context:** `@vercel/og` targets Vercel; its engine (Satori) runs anywhere, but rendering an image per request can exceed the free Worker's 10 ms CPU.
- **Decision:** `astro-og-canvas` generates `/og/[slug].png` for editorial posts during the build. Community posts use their cover image resized through Cloudflare Images (5,000 transformations/month free) with a branded static fallback.
- **Consequences:** Zero request-time cost; community share images are slightly less customised.

## D-010 · Tailwind v4 with design tokens in `@theme`

- **Date:** 2026-11-11 · **Status:** accepted
- **Context:** `astro add tailwind` installs Tailwind v4 (`@tailwindcss/vite`), which configures through CSS rather than `tailwind.config.js`.
- **Decision:** Tokens (`#FAFAFA` page, `#292929` ink, `#6B6B6B` muted, `#E6E6E6` line, `#1A8917` accent, serif body 20 px / 1.65, 680 px measure) are declared once in `src/styles/global.css` under `@theme`, and the Typography plugin is loaded with `@plugin`.
- **Consequences:** No JS config file; utilities such as `bg-page` and `text-ink` are generated from tokens; dark mode later is a token override.

## D-011 · AdSense first, community second

- **Date:** 2026-11-11 · **Status:** accepted
- **Context:** Google holds the site owner responsible for all content, including user-generated pages; "low value content" is the top rejection reason.
- **Decision:** Apply with 25 to 30 editorial posts (end of Phase 2). Build community features behind the `community_open` flag during review. Open community posting only after status "Ready", and gate `index_allowed` / `ads_allowed` per post on moderation quality.
- **Consequences:** Income starts earlier and the approval risk from user content is removed from the first review.

## D-012 · Project folder lives inside OneDrive for now

- **Date:** 2026-11-11 · **Status:** accepted with a caveat
- **Context:** The owner's working folder is under OneDrive. `node_modules` and `dist` generate thousands of small files that OneDrive tries to sync, which slows installs and can lock files.
- **Decision:** Keep the project here so it sits next to the plan. Recommended follow-up: exclude `tech-blog/node_modules`, `dist` and `.wrangler` from OneDrive sync, or move the repository to a non-synced folder such as `C:\dev\tech-blog` once it is on GitHub.
- **Consequences:** Possible slow `npm install` until the folder is excluded or moved.

## D-013 · R2 deferred to Phase 3

- **Date:** 2026-11-11 · **Status:** accepted
- **Context:** Enabling R2 requires a payment method on file even though the 10 GB allowance is free. R2 is used only for community image uploads, which arrive in Phase 3. The owner prefers not to add a card yet.
- **Decision:** Remove the `MEDIA` binding and its health check until Phase 3. Editorial images stay in the repo and are optimised at build time. Re-add the binding when community uploads are built.
- **Consequences:** Phases 0 to 2 need no card anywhere. Phase 3 starts with a 5-minute R2 enablement step. If the owner still declines a card then, the fallback is an outside free image host (Cloudinary free tier) behind the same upload route.

## D-014 · Public contact address on the domain, forwarded to Gmail

- **Date:** 2026-11-12 · **Status:** accepted
- **Context:** AdSense reviewers expect visible, working contact details. Putting the owner's personal Gmail on every page invites spam and ties the site to a personal account.
- **Decision:** Show `hello@trutiai.in` on the site; forward it to the owner's Gmail with Cloudflare Email Routing (free). The contact form delivers to `CONTACT_TO` (the Gmail) through Resend.
- **Consequences:** One 5-minute owner task (SETUP-GUIDE §13). Until it is done, mail to the public address bounces, so the task is on the Phase 1 checklist.

## D-015 · Ad units render nothing until approval

- **Date:** 2026-11-12 · **Status:** accepted
- **Context:** Placeholder ad boxes before approval are a known rejection trigger, yet layouts must reserve space to avoid layout shift later.
- **Decision:** `AdSlot` is placed in the article template now but outputs no HTML unless `ADS_ENABLED=true` and `ADSENSE_CLIENT` are set. The verification meta tag is likewise emitted only when `ADSENSE_CLIENT` is set.
- **Consequences:** Phase 4 is a config change plus slot ids, not a template change.

## D-016 · Own Tiptap JSON renderer instead of @tiptap/html

- **Date:** 2026-11-15 · **Status:** accepted
- **Context:** `@tiptap/html` renders through a DOM; its browser build throws in Workers and its server build uses happy-dom, which needs Node's `vm` module that Workers do not provide.
- **Decision:** `src/lib/render-doc.ts` renders the exact node and mark set the editor allows (headings, paragraphs, lists, quotes, code blocks, links, images, YouTube, rules) to HTML and plain text, then `sanitize-html` runs as a second guard. Heading ids are generated for the table of contents.
- **Consequences:** No DOM dependency, deterministic output, unit-tested. Adding a new editor extension means adding a case to the renderer (the test file lists them).

## D-017 · Local auth testing without Google

- **Date:** 2026-11-15 · **Status:** accepted
- **Context:** Google OAuth cannot run against localhost without the owner's client credentials, and Better Auth sets Secure cookies whenever `SITE_URL` is https.
- **Decision:** `.dev.vars` may set `AUTH_DEV_LOGIN=true` (enables Better Auth email/password only in that environment) and override `SITE_URL=http://127.0.0.1:4321`. In production, if `BETTER_AUTH_SECRET` is missing the auth routes answer 503 instead of running on a fallback secret.
- **Consequences:** The whole write/moderate/admin flow is testable with curl or Playwright locally; production never runs with forgeable sessions.

## D-018 · Invite-only writing via roles and an invited-emails setting

- **Date:** 2026-11-15 · **Status:** accepted
- **Context:** The plan tests community publishing with a few invited writers while AdSense reviews the site.
- **Decision:** While `community_invite_only` is true, new sign-ups get the `reader` role; emails in the `invited_emails` setting (or promoted from `/admin`) get `writer`. `community_open` separately controls whether published community posts are visible to the public and indexable.
- **Consequences:** Two independent switches: who may write, and whether the world can read. Both change from `/admin` without a deploy.

## D-019 · Edge caching lives in the middleware, keyed by path

- **Date:** 2026-11-15 · **Status:** accepted
- **Context:** Astro pages cannot easily wrap their own response in the Cache API; the plan wants community HTML cached for 10 minutes and purged on edit.
- **Decision:** The middleware caches GET responses for `/community`, `/p/*`, `/writer/*`, `/top` and the community sitemap (`src/lib/cache.ts`), and publish/edit/unpublish call `purgePostCaches`. Comments load through a server island and raises through JSON, so those never purge (D-007).
- **Consequences:** Worker CPU per cached hit is about a millisecond and D1 is not touched. Personal state on those pages is fetched client-side.

## D-020 · Own block handle instead of Tiptap's drag-handle extension

- **Date:** 2026-11-16 · **Status:** accepted
- **Context:** `@tiptap/extension-drag-handle` (MIT) imports the real-time collaboration package and Yjs at runtime, which we do not use.
- **Decision:** `src/islands/editor/blockOps.ts` implements find/move/duplicate/delete/insert-below on ProseMirror directly, and `BlockHandle.tsx` starts a native drag by setting a node selection and `view.dragging`, so ProseMirror's own drop handling moves the block.
- **Consequences:** No Yjs in the bundle; block operations are shared by the handle menu, the left rail and keyboard shortcuts.

## D-021 · Editor options are built once

- **Date:** 2026-11-16 · **Status:** accepted (bug fix, recorded so it is not reintroduced)
- **Context:** Passing a new extensions array to `useEditor` on each render makes Tiptap destroy and recreate the editor, which renders again: an endless loop that froze the page on the first keystroke.
- **Decision:** Extensions are created with `useMemo(..., [])` and `useEditor(options, [])`. Changing callbacks reach the extensions through refs.
- **Consequences:** Any new editor option that depends on state must also go through a ref, never through the options object. The same applies to `BubbleMenu`'s `shouldShow` (module-level function): a new function per render made it re-register its plugin in a loop that crashed the tab.

## D-022 · Browser end-to-end checks with Playwright

- **Date:** 2026-11-16 · **Status:** accepted
- **Context:** The editor is interactive (keyboard, selection, drag, timers). The desktop app's hidden browser pane throttles timers and cannot drive it reliably.
- **Decision:** `tests/e2e/editor.e2e.mjs` runs headless Chromium against `npm run preview` with the local dev login, checks each feature, and saves screenshots. A localhost-only `window.__editor` hook lets the script read the document.
- **Consequences:** `@playwright/test` is a dev dependency (Chromium downloads once per machine). Run it after every editor change.

## D-023 · Uploaded images live in KV until R2 is enabled

- **Date:** 2026-11-16 · **Status:** accepted (supersedes the "D1 fallback" idea in EDITOR-PLAN.md)
- **Context:** Writers need to upload images from their device. R2 needs a card on file (D-013). D1 can store blobs but returns them as number arrays that cost Worker CPU to convert; KV stores binary natively.
- **Decision:** The browser resizes and compresses (WebP, JPEG fallback; covers cropped to 1200 × 630, body images max 1600 px wide). `POST /api/media` checks the real file type from its first bytes, caps size at 2 MB and uploads at 40 per writer per day, and stores the file in the `CACHE` KV namespace as `media:<id>`. `GET /media/<id>.<ext>` serves it with a one-year immutable edge cache.
- **Consequences:** Free up to 1 GB (about 6,000 images) and 1,000 KV writes a day (two per upload). When R2 is enabled, move the files and switch the two routes; image paths stay the same. Image URLs pasted as links still hotlink the original site.

## D-024 · Minimum 600 words, no maximum

- **Date:** 2026-11-16 · **Status:** accepted (owner request)
- **Context:** AdSense rejects thin content; the site already required 600 words before a community article is indexable.
- **Decision:** `min_words` default is 600 for submission, the editor shows a progress bar toward it, and `npm run check:content` fails editorial posts under 600. Article length has no upper limit (only title, subtitle and summary are capped, for search-result display).
- **Consequences:** Every published article meets the indexing length. The welcome post (241 words) must be expanded before the AdSense application.

## D-025 · AI summary: one field, writer's edits are protected

- **Date:** 2026-11-16 · **Status:** accepted
- **Context:** The brief asked for an AI-generated SEO summary that refreshes when the article changes but never overwrites the writer's own text.
- **Decision:** One summary field (meta description and card text). `POST /api/ai/summary` uses the settings model with a generous output budget and one retry; answers are cleaned (forbidden openers, dangling endings, cut at a sentence or clause under 160 characters). The post stores `summary_source` (`ai` or `user`) and `summary_basis` (sentence fingerprints). After a 4-second pause the editor generates the first summary at 300 words, silently refreshes an AI summary when more than 30 % of the sentences changed (at most every 2 minutes), and only shows a "refresh?" note for a writer's own summary. Manual regenerate over a writer's summary asks first. 30 generations per writer per day.
- **Consequences:** About 45 to 90 neurons per generation. gpt-oss needs a large output budget because hidden reasoning counts against it; the moderation quality step was raised to the same budget.

## D-026 · URL slug follows the title until edited, locked after publishing

- **Date:** 2026-11-16 · **Status:** accepted
- **Context:** Changing a published URL breaks links and loses search ranking.
- **Decision:** The editor derives the slug from the title until the writer edits it; the server applies requested slugs only while `published_at` is empty, and a taken slug keeps the previous one with a warning instead of failing the save. No redirects yet, so even admins cannot change a published slug.
- **Consequences:** Stable public URLs. A redirect table can be added later if admins need to rename published posts.

## D-027 · Image URLs are imported, not hotlinked

- **Date:** 2026-11-16 · **Status:** accepted
- **Context:** Hotlinked images break when the other site changes, let that site track readers, and skip our compression.
- **Decision:** `GET /api/media/import?url=` (signed-in writers) fetches the image server-side and returns the bytes; the browser then crops/compresses it and uploads a copy through the normal `POST /api/media`. Safety: http(s) on standard ports only, no credentials, no IP literals or local names (`checkImportUrl`), the Worker's `global_fetch_strictly_public` flag blocks private destinations, redirects re-checked (max 3), 10 s timeout, 8 MB cap enforced while streaming, real file type checked (JPG, PNG, WebP, GIF; GIF becomes WebP). Linking as-is stays available only after a failed import, with a warning.
- **Consequences:** Imported images count toward the writer's daily upload limit and KV storage (D-023). Writers are reminded to use only images they have the right to publish.

## D-028 · No AI writing assistant in the article body

- **Date:** 2026-11-16 · **Status:** accepted (owner decision; cancels step D of EDITOR-PLAN.md)
- **Context:** The plan proposed a selection-only assistant (grammar, rewrite, simplify, titles, headings). The owner does not want AI writing inside articles.
- **Decision:** The article body stays entirely human-written; no assistant is built. AI remains only where it does not write article text: the summary/meta description in the settings panel (D-025) and moderation (D-004).
- **Consequences:** Simpler editor and no extra Workers AI spend. Supports the editorial policy and AdSense's preference for original, human-edited content. Revisit only if the owner asks.

## D-029 · Your articles are published from the editor as Markdown commits

- **Date:** 2026-11-16 · **Status:** accepted
- **Context:** Writing 25 to 30 articles as Markdown files with git is slow for the owner; the editor is far easier. Serving editor articles from D1 at `/blog/` would mean making the home page, topics, RSS, sitemap and search dynamic.
- **Decision:** Admin articles are `kind = editorial`. "Publish to blog" saves, validates with the same rules the content collection enforces, converts the Tiptap document to Markdown (`src/lib/markdown.ts`) with front matter, and commits `src/content/posts/<slug>.md` through the GitHub Contents API (`src/lib/github.ts`, fine-grained token on this repo only). The push triggers Workers Builds; the article becomes a normal static page with listings, RSS, sitemap, Pagefind and a share image. Update re-commits (adds `updatedDate`); Unpublish deletes the file (the slug stays reserved). Scheduling stores `scheduled_at`; the cron now runs every 15 minutes and publishes due articles (Top 10 and housekeeping still once an hour). Files carry an editor marker so a hand-written Markdown post with the same name is never overwritten. `GITHUB_DRY_RUN=true` (local only) keeps everything off GitHub for testing.
- **Consequences:** Two to three minutes from Publish to live. The repository is the record of published articles; the D1 row stays the editable source. Hand-written Markdown posts (like the welcome post) are not editable in the editor.

## D-030 · Essential improvements: what was built, what already existed, what waits

- **Date:** 2026-11-16 · **Status:** accepted
- **Context:** The owner shared a 16-section "Essential Product Improvements" list and asked to add whatever was missing and worth it. The site is AdSense-first with one admin and community posting closed (D-005), on the free plan.
- **Already in place:** Tiptap editor with Markdown shortcuts, tables, lists, quotes, code; autosave with status and local recovery; image upload with alt text, captions and compression; preview, word count, reading time, focus mode, shortcuts, templates; submission, AI moderation and review queue; scheduling; Better Auth sessions, backend role checks, Zod validation, HTML sanitising, Turnstile, per-user limits; canonical URLs, sitemaps, robots.txt, Article and Breadcrumb structured data, Open Graph images, clean locked slugs, noindex for unpublished and unapproved content; RSS; search (Pagefind); related articles; comments, replies, raises, reports; Top 10.
- **Built now:** version history and restore, optimistic locking (`posts.version`), technical metadata and reader technical reports with email notice, contributor dashboard sections, withdraw, trash and restore, profile and website link, request changes with required reasons, audit log, export, bulk invites, emergency switches, database backup script.
- **Waiting, and why:**
  - Extra roles (Super Admin, Editor, Moderator): there is one admin; the four existing roles cover it. Add when a second editor joins.
  - Reviewer assignment, inline editorial comments: need more than one editor.
  - Newsletter, notification centre, follows, bookmarks, reading history: need Resend and an audience; revisit after AdSense approval.
  - Media library with duplicate and unused detection: KV listing costs list operations and images are few; revisit when uploads grow or R2 is enabled (D-013).
  - Redirect manager: published slugs are locked (D-026), so nothing redirects yet.
  - Staging environment: a second Worker plus D1 database doubles setup for one person; local preview with dry-run publishing covers it for now.
  - Admin two-factor: sign-in is Google-only, so turn on Google 2-Step Verification for the admin account instead (SETUP-GUIDE §16).
  - AVIF conversion: the browser already compresses to WebP before upload; Workers cannot convert images within the free CPU limit.
  - Everything in the list's "postpone" section (RAG, knowledge graph, playgrounds, AI writing agents, Q&A, gamification).
- **Consequences:** One more migration (`0003_essentials`) for production. The trash is purged by the hourly cron after 30 days. Technical reports go to `CONTACT_TO` by email once `RESEND_API_KEY` is set; until then they appear only on `/admin`.

## D-031 · Campus Writers Programme: paid off-site, hidden behind a switch, current URLs kept

- **Date:** 2026-11-16 · **Status:** accepted
- **Context:** The owner shared a full product plan: a student contributor programme with rewards (₹200 first article, monthly prizes, ₹1,000 cap), a leaderboard, writer and admin dashboards, bookmarks, notifications and an explore page, using new URLs (`/articles/:slug`, `/author/:username`, `/writer/dashboard`).
- **Owner decisions (asked 2026-11-16):**
  1. **Ledger on the site, payment off-site.** Rewards are tracked (pending, confirmed, paid with reference, cancelled, adjustments) but no UPI or bank details are stored. The editor emails the writer to pay. Less to protect, no payment-data obligations.
  2. **Keep current URLs.** Articles stay at `/blog/:slug` and `/p/:slug`, writers at `/writer/:handle`, the dashboard at `/me`. New pages are added (`/articles`, `/leaderboard`, `/campus-writers`, `/join-us`, `/reward-policy`, `/admin/programme`). No indexed URL changes before AdSense review.
  3. **Build now, switch on later.** Everything sits behind `programme_open` (default false); the pages 404 for visitors and admins can preview. Consistent with D-011 (AdSense first).
- **Choices made in building it:**
  - Upvotes reuse raises: competition upvotes count accounts, not raises (one per account), excluding the writer. Writers cannot raise their own article; readers can take their raises back.
  - Suspicious votes (account younger than two days when voting, or a voter who only ever upvoted this writer) are shown to the editor and left out of the score, not deleted.
  - Score = weights from `competition_weights` (default 30/25/20/15/10) over editor marks 0 to 10 and upvotes scaled to the month's best. Ties: more genuine upvotes, then earlier publication. One prize per writer per month (best article only).
  - The cap counts everything not cancelled (first-article reward, prizes, adjustments). A prize above what is left is cut, and the ledger note says so.
  - Months follow India time. Only community articles published in the month and inside `programme_start`..`programme_end` qualify.
  - The `rewards` table has no foreign key to `user`, so financial records survive account deletion.
  - Notifications are in-site only (no email digest yet), one D1 write each; announcements are capped at 5,000 accounts.
  - Rewards are publisher-funded and the policy page says they are not advertising revenue sharing.
- **Not built, and why:**
  - Withdrawal requests and stored payment details: decision 1.
  - Separate `/writer/*` dashboard routes and an `/editor` workspace: `/me` and `/admin` already hold these; one editor today (D-030).
  - Homepage sections for trending, leaderboard and contributors: the homepage is static for speed and AdSense; dynamic sections would make it per-request. Linked from the header (Explore) and, once the programme is on, from the programme pages.
  - Newsletter and email digests: need Resend set up and an audience.
  - Topic pages with descriptions per topic: `/topics`, `/tag/:slug` and `/articles?category=` cover browsing; revisit with more articles.
  - Writer analytics charts and per-month comparisons: totals and per-article numbers are on `/me`; charts wait for real traffic.
- **Update 2026-11-16 (D-032):** the owner has no budget for prizes for every writer, so the paid programme stays switched off. Internship applications are not taken on the site.
- **Consequences:** Migration `0004_programme` for production. Turning the programme on is one switch in `/admin/programme` after setting the dates. The editor scores each month's articles before finalising.

## D-032 · Internships tracked by a code per intern; recruiting, projects and certificates stay off-site

- **Date:** 2026-11-16 · **Status:** accepted
- **Context:** The owner wants college students to write, but has no budget to pay prizes to every writer. Instead they offer unpaid one-month internships: each intern gets unique projects, builds them and writes one article per project with their code. A certificate follows after 3 published articles.
- **Owner decisions (16 Nov 2026):** recruit through LinkedIn and personal email (no application form on the site); give projects by email; give each intern a unique code they paste in the editor; see on a separate admin page who has reached 3 published articles; email the certificate personally.
- **Built:** `intern_codes` (code, name, Google email, note, certificate-sent date) and `posts.intern_code`; an "Internship code" box above "Submit for review"; `/admin/internships` linked from `/admin`.
- **Choices made:**
  - The code is tied to the intern's Google email, so a leaked code cannot be used by someone else, and only articles by that account count.
  - Only published community articles count; the target is the `internship_articles` setting (default 3).
  - Creating a code makes the person a writer immediately (or on first sign-in through the invited list), so the owner does not have to invite them separately.
  - A code that articles already use cannot be deleted.
- **Considered and dropped (same day):** an on-site project pool with assignments, submissions, reviews and generated certificates with a verification page. The owner preferred handling projects and certificates personally; the simpler version is less to maintain.
- **Note for later:** while `community_open` is false, interns' articles are published but not public. To show them before AdSense approval, republish the best ones as editorial articles, or open the community.
- **Consequences:** Migration `0005_intern_codes` for production.

## D-033 · Brand colours and logo on a light site

- **Date:** 2026-11-16 · **Status:** accepted
- **Context:** The owner supplied a logo and favicon (white emblem, purple accent, made for dark backgrounds) and asked for green to become `#6a5cb1` and the other site colour to become `#f0ede6`.
- **Decision:** `#6a5cb1` replaces every green (accent tokens and status chips); `#f0ede6` is the page background, with a slightly lighter cream for cards. On the light site the logo's white parts are drawn in the ink colour (`#292929`); the logo's own purple (`#7665B8`, favicon `#6D699A`) is kept unchanged. The SVG favicon switches the emblem to white in dark browser themes; the ICO and Apple icon sit on a cream square so they show on any tab.
- **Why:** white artwork is invisible on a cream page. Muted text was darkened to `#625e57` to keep 4.5:1 contrast on cream (hard rule 7); white on `#6a5cb1` is about 5.6:1.
- **Consequences:** The logo's wordmark is SVG text in Arial, so it renders with the visitor's Arial or Helvetica (or a close sans-serif on Android). If exact letter shapes matter, export the wordmark as outlined paths from the design tool and replace `public/logo.svg`.

## D-034 · White page, live header search, account menu

- **Date:** 2026-11-16 · **Status:** accepted
- **Context:** The owner found the cream background dull, wanted a more attractive front end, a search box that works in place, a sign-in button for visitors and a profile menu, the welcome post removed, and two public emails.
- **Decision:** White page with lavender tint bands and the purple accent; a redesigned home page; live search through a small JSON endpoint that reuses the explore page's matching (`src/lib/articles.ts`) instead of Pagefind, because Pagefind only indexes pre-rendered editorial pages and would miss community articles. The header's account area stays client-side (pages are static) and builds the menu with DOM methods, so user names can never inject HTML.
- **Emails:** `akhilendrad@trutiai.in` is the main address and `CONTACT_TO`; `trutiai@proton.me` is listed as the second address. This replaces `hello@trutiai.in` and the Gmail forwarding plan (D-014).
- **Consequences:** Search results can be up to 10 minutes old (edge cache). With no editorial articles, the home page shows a short notice; it fills automatically as articles are published. The `/search/` (Pagefind) page still exists but is no longer linked.

## D-035 · Compact article rhythm; alt text is not a caption

- **Date:** 2026-11-16 · **Status:** accepted
- **Context:** The owner found too much space between dividers and text, in tables and between list points, both while writing and on the site, and saw the image file name appear with uploaded images.
- **Decision:** Override the Typography plugin's default margins inside `prose-article` (used by both the editor and article pages) with a compact rhythm. Stop pre-filling alt text from the file name, and stop rendering alt text as a `<figcaption>`.
- **Why:** The plugin's defaults are sized for 16px text and double up inside lists and table cells because the editor wraps each item in a paragraph. Alt text describes the image for screen readers and search; showing it as a caption duplicated it, and a file name is a poor description anyway.
- **Consequences:** Writers must type a short description for every image (it is still required). Articles saved before this change keep their old caption until they are saved again.

## D-036 · Removed public pages get 301 redirects; sitemap lists only indexable pages

- **Date:** 2026-11-17 · **Status:** accepted
- **Context:** Google still showed the deleted welcome article (404), and the sitemap listed private, hidden and noindex pages.
- **Decision:** Keep a map of removed public URLs in `src/lib/legacy.ts`, each with a small on-demand route returning 301 to the closest live page (the welcome article → About, which covers the same ground). Filter the sitemap to indexable pages only; the programme pages rejoin it when the programme opens; author pages join once editorial articles exist.
- **Why:** 301 tells Google to replace the old address; a 404 keeps it as an error until it is recrawled several times. Sitemaps that list redirects, 404s or noindex pages lower the trust Search Console gives the rest of the sitemap.

## D-038 · Students section: browser-only tools with explained formulas

- **Date:** 2026-11-20 · **Status:** accepted
- **Context:** Traffic is near zero with one article. Tools that students search for every semester (attendance, SGPA/CGPA, CGPA to percentage) bring repeat visits and suit AdSense, and the owner asked for a students page with several tools.
- **Decision:** A `/students/` hub with tools that run entirely in the browser (static pages plus Preact islands): no Worker CPU, no database, no sign-in. Each page explains the formula with a worked example and FAQs, so it is useful content, not a bare widget.
- **Accuracy:** formulas are shared code with unit tests. The CGPA to percentage converter lists only formulas we can state with confidence (×10, VTU's (CGPA − 0.75) × 10, ×9.5) plus a custom multiplier, and tells students to use their own university's printed rule when it differs. More universities are added only after checking their official regulations.
- **Not yet:** AI tools (answer checker, error explainer, resume checker) and the placement prep hub, which need sign-in, daily limits and human-written question banks.

## D-039 · Resume builder: PDF made in the browser with pdf-lib and standard fonts

- **Date:** 2026-11-20 · **Status:** accepted
- **Context:** The owner asked for a resume builder in the Students section with classic templates popular with tech students, producing a PDF.
- **Decision:** Build the PDF in the browser with pdf-lib, loaded on first preview. Three single-column templates using the PDF standard fonts (Times, Helvetica), real text and clickable links. Data stays in localStorage; nothing is sent to the server.
- **Why not print-to-PDF or an image export:** the browser print dialog differs on every phone and adds page headers; HTML-to-image libraries produce a picture of the resume, which applicant tracking systems cannot read. pdf-lib gives the same file everywhere with selectable text, at no server cost.
- **Trade-offs:** standard fonts cover Latin characters only, so Hindi or emoji show as "?" (the page warns). Typography is limited to Times and Helvetica; embedding other fonts would add 100–300 KB per font.

## D-053 · Products and services in D1, downloads in KV, header link via a cached switch

- **Date:** 2026-11-30 · **Status:** accepted
- **Decision:** One `offerings` table for products and services, each with its own page written in a small, safe Markdown subset (everything escaped; only https and site links/images). Downloads are stored in KV (no card for R2), streamed in and out so large files stay within the Worker CPU limit; limited to zip, pdf, crx, xpi, vsix and apk up to 20 MB, always sent as attachments. Executables (.exe, .msi) are not allowed, to protect the domain's reputation with browsers and Google. The static header and footer reveal the Products link from a tiny edge-cached `/api/site` switch, checked once per visit.
- **Note:** Chrome does not install `.crx` files from websites; offer extensions through the Chrome Web Store link, or a zip with "Load unpacked" steps for testers.

## D-052 · An ambassador's profile college is derived from the role

- **Date:** 2026-11-28 · **Status:** accepted
- **Decision:** While someone is an ambassador, their profile college equals the college they represent (set on assign and code redeem, enforced on save, repaired on /me and hourly). On removal the college is cleared if it is still that college, because the role set it; the student can add their real college again.

## D-051 · Site diagnosis follow-up: Explore is the one listing; claims describe the real process

- **Date:** 2026-11-28 · **Status:** accepted
- **Decision:** `/articles/` (Explore) is the indexable list of all articles; `/community/` stays as a page but is `noindex` and not in the sitemap, and internal links point to Explore. Public wording now describes the actual moderation (automatic checks, editor for borderline) instead of promising an editor reads every article. Article content issues (sources, typos, stray code-block labels, image descriptions in published articles) are the writer's to fix in the editor; AI does not rewrite article bodies (D-028).
- **Not done here:** per-university CGPA formulas (need checking against each university's official regulation), share images per tool, newsletter signup (no email service), Search Console/Bing setup (owner accounts).

## D-050 · Private reply threads per recipient; 30-day retention for messages

- **Date:** 2026-11-28 · **Status:** accepted
- **Decision:** Replies are rows keyed by (notice, recipient), so a message sent to many people never shows one person's reply to another. Only people whose notification proves they received the message can reply. The hourly job deletes notices older than 30 days with their replies and the notifications that link to them (owner request: keep the database small and conversations short-lived). Suggestion and removal notices about articles follow the same rule, so an article's "sent to the writer" history also clears after 30 days.

## D-049 · Tool usage: anonymous daily counters in D1

- **Date:** 2026-11-27 · **Status:** accepted
- **Decision:** One row per (India-time day, tool, action) with a counter, incremented by `/api/track`. No cookies, user ids or addresses are stored, so the privacy policy needs no change. One D1 write per event, far below the free limit. Cloudflare Web Analytics or Google Analytics were not used because they cannot count clicks inside the tools without extra scripts.

## D-048 · Admin article review: suggestions and removals reuse notices; delete means trash

- **Date:** 2026-11-26 · **Status:** accepted
- **Decision:** Suggestions and removal notices are rows in `notices` (with `post_id` and `kind`), so the writer reads them like other notices and the admin sees the history per article. "Delete" moves the article to the Trash instead of erasing it, so a mistake can be undone; the writer is always told why. Editorial (admin) articles are not deleted from here.

## D-047 · Events stored in D1, times entered in India time

- **Date:** 2026-11-26 · **Status:** accepted
- **Decision:** An `events` table managed on /admin/events; pages are on-demand and edge-cached (purged on every change, 10-minute cache so "Today" and "past" stay current). Times are typed in IST and stored as UTC. Event structured data helps Google show the events.

## D-046 · Admin notices to ambassadors and interns through the existing notifications

- **Date:** 2026-11-26 · **Status:** accepted
- **Decision:** The full message is stored once (`notices`); each recipient gets an ordinary notification (one D1 row) linking to it. Interns are found by the email on their internship code; those without an account are listed but skipped. No email is sent (no paid email service); the notification badge in the header shows new notices.

## D-045 · More categories and a writer's own category

- **Date:** 2026-11-26 · **Status:** accepted
- **Context:** Writers found 5 categories too few. AdSense prefers a clear site focus.
- **Decision:** 23 fixed tech categories for writers, but the home page, footer and About keep the 5 main topics. A writer may type their own category (`c:<name>`, 2 to 30 safe characters); moderation still reviews the article itself.

## D-044 · Interns and ambassadors page: admin-curated profiles behind an on/off setting

- **Date:** 2026-11-26 · **Status:** accepted
- **Context:** The owner wants a public page for interns who completed the internship and for campus ambassadors, profiles added from the admin area, and a way to turn the page off.
- **Decision:** A `people` table the admin fills (no automatic publishing of interns: completion is the owner's call). Ambassadors already assigned to colleges can be included automatically. The page is on-demand and edge-cached, purged on every change, and returns 404 while `people_page_open` is false.
- **Trade-off:** settings are cached for up to 60 seconds per Worker instance, so turning the page on or off can take about a minute everywhere.

## D-043 · Portfolio builder: one self-contained HTML file, hosted by the student

- **Date:** 2026-11-20 · **Status:** accepted
- **Context:** The owner wants a portfolio builder with many templates, custom colours and a guide to launch on Vercel or Netlify.
- **Decision:** Generate one `index.html` with inline CSS, system fonts and the photo as a data URL, entirely in the browser. Students host it themselves (free on Netlify or Vercel), so TrutiAI stores and serves nothing. Templates are data (layout, font, heading style, palette), so new ones are a few lines. The zip is written by a 60-line store-only writer instead of a library.
- **Safety:** all text is escaped, links are limited to http(s), mailto and tel, the photo must be a JPEG/PNG/WebP data URL, and the preview iframe runs with scripts disabled.
- **Growth:** an optional footer link back to the builder (on by default, can be turned off).

## D-042 · DSA sheet: static problem list, progress in D1, company lists from student reports

- **Date:** 2026-11-20 · **Status:** accepted
- **Context:** The owner wants the best DSA sheet in the Students section, with tracking, charts, badges and company-wise questions.
- **Decision:** The problem list is static data in the code (`src/lib/dsa-sheet.ts`), so the page is pre-rendered and Google sees every title. Only titles and links to LeetCode are listed, never problem statements. Progress is one D1 row per user and problem (deleted when cleared); badges and charts are computed from it, so nothing else is stored. Signed-out progress uses localStorage and is merged on sign-in.
- **Update 2026-11-20:** company-wise reports were removed at the owner's request (`0009_drop_dsa_reports`).
- **Company-wise (removed):** reliable company lists are not public (LeetCode's tags are paid and theirs), and invented tags would mislead students. Students report "asked at" from a fixed company list; counts are shown as student reports, not official lists.
- **Trade-offs:** company lists start empty and grow with reports; ambassadors can help seed them. One D1 write per tick, well within the free plan.

## D-041 · Writer dashboard from existing counters; ambassador codes; students counted by profile college

- **Date:** 2026-11-20 · **Status:** accepted
- **Context:** The owner asked for a per-writer dashboard (upvotes, comments, views, articles per month) with charts, an ambassador view of how many students from their college joined "with no code", a code ambassadors enter to become ambassadors, and profile editing (GitHub, LinkedIn, photo).
- **Decision:** Monthly numbers come from the existing `post_stats` daily rows and post publish dates, read in chunks of 100 ids; no new writes per view. Charts are server-drawn SVG bars, so no chart library ships to the browser. Students "joined" are users whose profile college equals the ambassador's college (case-insensitive), so students need no code; the college field suggests names from the college list to keep spellings matching. Ambassador codes are one per open college, random, one-time, and stored on the college row.
- **Trade-offs:** a student who types their college differently is not counted; the datalist reduces this, and the admin can see counts per college. Avatar photos are resized in the browser to stay within the Worker CPU limit.

## D-040 · Campus ambassadors: one per college, recruited off-site, badge on the profile

- **Date:** 2026-11-20 · **Status:** accepted
- **Context:** The owner wants one ambassador per college, found through LinkedIn and email, with a profile badge, a certificate, their name on the site and internship priority.
- **Decision:** A `colleges` table the owner fills (pasted lists are accepted), with a nullable `ambassador_id` and unique indexes so a college has at most one ambassador and a person represents at most one college. No application form on the site (same as internships, D-032); the public page lists the email address instead and shows the colleges still open, which helps recruiting.
- **Not done:** generating a list of "all colleges". India has thousands of engineering colleges and a made-up list would contain errors; the owner can paste an official list (for example AICTE's approved institutions). Referral tracking was offered and not chosen.

## D-054 — Design refresh: clean and colourful (13 Dec 2026)
Owner found the old flat lavender look unattractive and chose direction B of three (dark tech, clean colourful, warm student). Light pages stay for readability and AdSense; colour comes from per-item hues, shadows, gradient accents on headings and a product collage in the hero. Fonts are self-hosted through @fontsource-variable (no Google Fonts request, no extra privacy notice). All hue text colours keep 4.5:1 contrast.

## D-055 — Certificates on the site, verified by URL (13 Dec 2026)
Owner chose website certificates over template files, signed "TrutiAI Team" (no personal name). Each certificate is a D1 row with a random public code; its page is the proof (QR code points to it) and revoking changes the page. The PDF is made by the visitor's browser (print to PDF with an A4 landscape @page), so the Worker does no PDF work and stays inside the free CPU limit. Rejected: server-side PDF generation (CPU, bundle size) and editable Word templates (no verification).

## D-056 — Certificate ownership: server-checked owner page, no stored PDF (13 Dec 2026)
Owner asked that only the intern can view and download their certificate, with a public page that verifies but never exposes it. The full certificate renders only on /me/certificates/<code>/, where the server compares the signed-in account's VERIFIED email (Google sign-in) with the certificate's registered email on every request; the code in the URL grants nothing. Instead of storing PDFs in private storage with signed URLs (the spec's suggestion), no PDF is stored at all: the owner's browser prints the protected page to PDF. This is stricter (nothing to leak, no storage key, no URL) and stays on the free plan (R2 is not enabled; server PDF generation would exceed the 10 ms CPU limit). The public /verify/<code>/ page never reads the session and shows only approved fields; it is rate limited with the free Workers Rate Limiting binding. Changed from D-055: the signatory is now Akhilendra Dwivedi, Internship Coordinator (owner's request).

## D-057 — GATE practice: static questions, solved flags in D1 (15 Dec 2026)

Questions and answer keys stay in static JSON shipped with the page, and answers are checked in the browser (no Worker CPU or D1 reads per check). Only enrolment and solved flags are stored: one D1 write per enrol or toggle. Only enrolled users can save flags, which keeps writes to people who chose to track. NAT answers are checked with a tolerance from the answer's decimal places; answers that cannot be checked automatically get only "Show answer".
