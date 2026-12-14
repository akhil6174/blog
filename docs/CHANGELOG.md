# Changelog

All notable changes to this project. Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Add entries under **Unreleased** with the date; cut a version when a phase completes.

## [Unreleased]

### 2026-12-15 — Account menu scrolls

- The account menu (hover on your profile picture) now scrolls inside itself when it is taller than the screen, so the lower admin links and Sign out are reachable.

### 2026-12-15 — Admin GATE CSE users; tap-to-choose profile fields

- New `/admin/gate/`: enrolled candidates, subject enrolments and questions solved, a per-subject table, and every enrolled user with their subjects and solved counts (search by name or email). Linked from the dashboard and the account menu.
- Profile: College is now a searchable list of tappable college buttons (with "use what I typed" if it is missing) instead of a dropdown; Interests are tappable chips (20 common ones plus your own, up to 8). Interests limit raised to 300 characters on the server.

### 2026-12-15 — GATE CSE practice: solve, check and track (D-057)

- Subject pages are now interactive: a topic bar, "One by one" or "All in topic" views, MCQ options to tick (radio), MSQ tick boxes, NAT number box, "Check answer" and "Show answer".
- Enroll per subject (sign-in needed). Each question has an Unsolved / Solved button; a correct check marks it solved. Progress shows on the subject page and the subject list.
- New tables `gate_enrollments`, `gate_progress` (migration 0020_gate), API `/api/me/gate`. Import script now outputs options and an answer key; topic letter prefixes removed so duplicate topics merge.

### 2026-12-15 — GATE CSE practice
- New /students/gate-cse/ lists 10 GATE CSE subjects; each /students/gate-cse/<subject>/ shows all 500 questions by topic with a "Show answer" toggle. Questions without an answer are listed last (currently only Computer Networks Q300).
- Pages are static (built at deploy), no JavaScript. Data is in src/data/gate/, made by scripts/gate-import.mjs.
- Added to the Students tools list.

### 2026-12-13 — Certificate layout simplified
- Removed the details strip (institution, role, dates were printed twice) and the "what they did" line; the statement now carries them once and the content is centred. The admin form no longer asks for "what they did".
- Fix: printing no longer adds a blank second page.
- Closing line now reads: "We appreciate the commitment and contributions made during the internship and wish success in future endeavours." (ambassadors: "during the Campus Ambassador programme").


### 2026-12-13 — Certificates: owner-only access and public verification (D-056)
- Certificate design: dates as "20 November 2026 to 20 December 2026"; statement "has successfully completed an internship at TrutiAI as a [Role] from [Start] to [End]."; specific roles (plain "Intern" refused, suggestions in the admin form); signatory "Akhilendra Dwivedi, Internship Coordinator, For TrutiAI"; larger, readable seal; a details strip (institution, role, start, completion) fills the empty space; QR code larger with a white quiet zone, pointing to /verify/<ID>/.
- Ownership: every certificate has the owner's registered email (never shown publicly) and is linked to their account. /me/certificates/<ID>/ shows the full certificate and Download PDF ONLY to the signed-in account whose verified email matches (checked on the server on every request; others get 403, visitors are sent to sign in, unverified accounts are refused).
- No PDF file is stored anywhere: the owner's browser makes the PDF from the protected page, so there is no file URL to leak.
- Public /verify/<ID>/: status (Valid / Revoked / Invalid), ID, name, role, duration, issuer, issue date only. No certificate, PDF, email or institution. Not cached, so revocation shows at once. Rate limited to 30 lookups a minute per IP (Workers Rate Limiting binding VERIFY_LIMITER).
- My certificates (/me/certificates/ and a dashboard band): title, role, completion date, ID, status; view, download, copy verification link, open public page; empty state.
- Admin: owner email, start and completion dates, edit, preview, revoke, delete. Audit log records issue, update, view, denied access, revoke and delete.
- Old /certificates/<ID>/ links redirect to /verify/<ID>/. Migration 0019 adds email, user_id, start_on, end_on.
- Test: tests/e2e/certificates.e2e.mjs (43 checks).


### 2026-12-13 — Certificates for interns and campus ambassadors (D-055)
- /admin/certificates: issue an Internship or Campus Ambassador certificate (name, role, college, period, one line of work, date), optionally filled from the People page; copy link, revoke / make valid, delete.
- /certificates/<code>/: the certificate (A4 landscape, scales on phones), "Verified" or "Not valid" banner, Download PDF (browser print, one A4 page), Copy link, Add to LinkedIn. QR code drawn server-side with uqr. noindex.
- /verify/: type a certificate ID to check it. Codes look like TAI-INT-26-7KQ4X9 / TAI-CA-26-7KQ4X9.
- New table `certificates` (migration 0018). Test: tests/e2e/certificates.e2e.mjs (24 checks).


### 2026-12-13 — Design refresh (D-054)
- New look, direction B "clean and colourful": stronger violet accent (#5b4bd5), self-hosted Plus Jakarta Sans headings and Inter body (Fontsource), soft hero glow, lifted cards with shadows, per-item colours (.hue-* in global.css) for tools, topics and services.
- Home: hero now leads with products and services for industries (healthcare, restaurants, education, mobility, businesses), a collage of RouteAlike, the restaurant demo and an AI workflow card; students get a small secondary link. Also a "What we do" band, colourful tool and topic cards, gradient writing band.
- Students hub and Products page restyled to match; service buttons use each service's colour.
- Fix: the SGPA table on phones no longer pushes the page sideways (inline overflow on the scroller).


### 2026-12-11 · Products page: images, live demos, counters; Services link in the menu

- **Menu link fixed:** the header remembered "page off" for the whole visit, so people who had visited before the page was switched on saw no link. It now remembers only "on" (10 minutes) and checks again otherwise. The link is labelled **Services**.
- **Card images:** RouteAlike, restaurant and hospital cards use the owner's screenshots; the two AI services use simple illustrations (no image generator available). Images ship in `public/images/products/`; the admin can replace them on `/admin/products`.
- **Live demo** buttons on the restaurant and hospital cards and pages.
- **Counters** under the services (up to 6, count up on scroll), edited on `/admin/products`; empty values are hidden (setting `products_stats`).
- Migration `0017_product_images` sets the images, demo links and starting counters, only where nothing was set yet.

### 2026-12-10 · Products page live: RouteAlike and four services

- `/products/` layout: Products first (cards with the main button and "Learn more"), then **Services** below as cards.
- Migration `0016_seed_products` adds the **RouteAlike** product (routealike.in: cab sharing with verified classmates, free, 107+ colleges) and four services (**Hospital automation**, **Restaurant automation**, **AI enablement**, **AI automation for production**), each with its own page, and switches the Products page on. Items already present with the same address are left unchanged; everything stays editable on `/admin/products`.

### 2026-11-30 · Products and services pages; AI and technology positioning; no founder name on About and footer (D-053)

- **Positioning:** the homepage hero, site tagline and description present TrutiAI as AI services and software for organisations, products and free student tools, and a technology publication ("Work with us", "Free student tools", "Read articles"). No client names.
- **About** rewritten without the founder's name: what we do (AI services and technology solutions, products and free tools, the publication), how we work, how we are funded, contact. **Footer:** "Made in India" instead of the owner line. Privacy policy and terms still name the operator.
- **Products page** `/products/`: Products (live, usable) and Services side by side; each item has its own page `/products/<address>/` with icon, cover, tagline, badge, price, main button, links, description in simple Markdown, screenshots, and **downloads hosted on the site** (zip, pdf, crx, xpi, vsix, apk; up to 20 MB, streamed into KV and served at `/files/<key>/<name>`). SoftwareApplication/Service structured data.
- **Admin** `/admin/products` (dashboard button and account menu): turn the page on or off; add, edit, publish/hide and delete products and services; preview hidden pages while signed in. Deleting an item or removing a download deletes the stored file.
- The **Products link** in the header and footer appears only while the page is on (checked once per visit through `/api/site`, edge-cached). The page and items are in `sitemap-community.xml` only while on.
- Migration `0015_offerings`. Tests: `tests/simple-md.test.ts` (4), `tests/e2e/products.e2e.mjs` (30).

### 2026-11-28 · Fix: an ambassador's profile college follows their role (D-052)

- Assigning an ambassador by email now always sets their profile college to that college (before, an existing college was kept, so someone moved to another college still showed the old one, locked).
- Removing an ambassador clears that college from their profile, so they no longer count as a student there; the field is unlocked and they can add their real college.
- Ambassadors whose profile shows the wrong college are repaired when they open their dashboard and by the hourly job.
- Test: `tests/e2e/ambassador-college.e2e.mjs` (8 checks).

### 2026-11-28 · Admin: students by college

- `/admin/students` (dashboard button and account menu): signed-up students grouped by the college in their profile (letter case and spaces ignored), with totals, "+N this month", whether the college is in your list and has an ambassador, and a dropdown listing each student (name, email, joined, role, ambassador badge). Search by college, student name or email; sort by count or A–Z. Banned accounts excluded.
- Test: `tests/e2e/students-by-college.e2e.mjs` (11 checks).

### 2026-11-28 · About, Terms, Privacy and Community guidelines strengthened; founder name

- Founder shown as **Akhilendra Dwivedi** everywhere (site settings, author profile, About, footer "Owned and operated by"). The founder's GitHub link was removed from the author profile and its structured data; writer pages of admins no longer show GitHub or LinkedIn.
- **About** rewritten: who owns and runs the site, what it publishes (any area of technology, no fixed category list), how articles are checked before and after publishing, student tools, students and writers, how the site is funded, contact.
- **Footer:** the Topics column is replaced by a Students column (tools, Campus Ambassadors, Events).
- **Terms of use** expanded: eligibility and minors, prohibited uses, AI-help disclosure, student tools disclaimer, Campus Ambassador/internship/event terms (voluntary, not employment), 30-day message retention, copyright notices, liability, account ending, complaints contact.
- **Privacy policy:** profile details, DSA progress, programme data, retention table (messages 30 days, trash 30 days, logs 90 days, contact messages 2 years), security, complaints contact.
- **Community guidelines:** any area of technology; what a good article includes (own work, sources, versions, image descriptions, honest titles); AI use; personal data; corrections; search-engine indexing after review.
- Legal pages dated 28 November 2026.

### 2026-11-28 · Fixes from the full site diagnosis (D-051)

- **One listing for Google:** `/community/` is now `noindex` and out of the sitemap; article breadcrumbs, category and tag links point to `/articles/` (Explore). Breadcrumb structured data follows.
- **Titles:** the brand is added once ("About TrutiAI", not "About TrutiAI · TrutiAI").
- **Topics page** now lists every topic and tag that has articles, community articles included, with counts (it was empty because it read only editorial articles). On-demand, edge-cached, refreshed on publish.
- **Explore** offers only topics that have articles, with counts.
- **Claims match how publishing works:** homepage, Students and Campus Writers say every article is checked (automatic checks first, an editor for anything that needs a closer look); About says articles state what was run or measured and link sources for the rest.
- **Articles** show an "Updated" date when changed more than a day after publishing.
- **Homepage** has a "Free tools for students" strip in the page itself (visible to search engines without scripts).
- **Editor:** before submitting, images with placeholder descriptions (e.g. "image 1794839540873") are flagged; selecting an image shows "Edit description". Heading anchors are longer (80 characters, cut at a word).
- **Resume builder:** FAQ says ten templates; a warning shows while example details (not the student's) are still in the resume.
- **Writer pages:** full-size share image instead of a stretched 96-pixel avatar; descriptions say how many articles and the latest title.
- **Campus Ambassadors:** "sign in with Google first" is step 1. `/admin/ambassadors` can edit a college's name, city and state to clean up the list (the ambassador's profile college follows).
- **Privacy policy:** explains browser storage used by the tools and the anonymous tool usage counts.
- Test: `tests/e2e/audit-fixes.e2e.mjs` (21 checks).

### 2026-11-28 · People page admin: fill a profile from an email

- `/admin/people` add/edit form has an email box with "Fill from account": it fills name, photo, college, GitHub, LinkedIn, website and bio from that person's TrutiAI account (whatever they have set), picks intern or ambassador (an ambassador's college comes from their assignment), and suggests a role. An optional role box next to the email sets your own role (used instead of the suggestion, e.g. for someone who is neither). Everything stays editable before saving. `GET /api/admin/people?email=`.
- Profile photos may now also be the person's Google profile photo. Test: `tests/e2e/people-lookup.e2e.mjs` (15 checks).

### 2026-11-28 · Campus Ambassadors page: only the list of ambassadors

- `/students/campus-ambassadors/` no longer shows colleges still looking for an ambassador or the "N ambassadors so far · N colleges" counts; it shows the role, benefits and the list of current ambassadors.
- `/people/` section buttons no longer show counts.

### 2026-11-28 · Replies to admin messages; messages deleted after 30 days (D-050)

- Recipients (ambassadors, interns, writers who got a suggestion) can reply under the message on `/me/notices/<id>/`. Each person has a private conversation with the admin; others never see it.
- Admins are notified ("<name> replied to “<title>”"). `/admin/messages/` shows reply counts and a "new" badge; `/admin/messages/<id>/` shows every conversation with a reply box per person. The recipient is notified when the admin answers.
- Messages, suggestions and removal notices, with their replies and notifications, are deleted automatically 30 days after sending (hourly job). Both sides see the deletion date.
- `/admin/messages` moved to `src/pages/admin/messages/index.astro`. Migration `0014_notice_replies`. Test: `tests/e2e/replies.e2e.mjs` (21 checks).

### 2026-11-27 · Student tool usage counts; ambassador codes without the jump (D-049)

- `/admin/usage` (dashboard button and account menu): visits, uses and key clicks for every student tool (resume PDF downloads, portfolio zip and HTML downloads, DSA problems ticked) for today, 7 days, 30 days and all time, with 30-day charts.
- Counting: each tool page reports one visit and, on the first typing or click, one use; downloads and ticks report each click (`/api/track`, beacon, never slows the page). Anonymous: one number per India-time day, tool and action, nothing about the visitor stored. Unknown tools/actions refused; a per-address limit stops scripted inflation.
- `/admin/ambassadors`: "Create code" shows the code in its row without reloading or jumping to the top; other actions reload and return to the same place; messages appear as a pop-up at the bottom.
- Migration `0013_tool_usage`. Test: `tests/e2e/usage.e2e.mjs` (17 checks).

### 2026-11-26 · Admin article review: read any article, send suggestions, delete with notice (D-048)

- `/admin/articles/` (dashboard button and account menu): every article in any state, drafts included, with status filter, search by title or writer, and paging.
- `/admin/articles/<id>/`: the full article, writer details and numbers, last editor note, and actions: **Send suggestion** (the writer gets "Suggestion from Akhilendra on “…”", opening the full text with an "Edit your article" button; the article does not change), Approve / Request changes / Reject / Unpublish (existing decisions), and **Delete and notify** (moves to the Trash, removes it from the site, sends the writer a removal notice with the reason; restorable from the dashboard Trash). History of everything sent about the article.
- Review queue titles on the dashboard now open this page.
- Migration `0012_notice_posts` (`notices.post_id`, `notices.kind`). Test: `tests/e2e/admin-articles.e2e.mjs` (18 checks).

### 2026-11-26 · Search Console: /people/ out of the static sitemap; events in the sitemap

- `/people/` was listed in the static sitemap while switched off, so Google got a 404. It is now excluded there and listed in `sitemap-community.xml` only while the page is on.
- Each published event page (`/events/<id>/`) is now in `sitemap-community.xml`; the sitemap refreshes when events or the people page change.

### 2026-11-26 · More categories, messages to ambassadors and interns, events page (D-045, D-046, D-047)

- **Categories:** writers can pick from 23 categories (the 5 main topics plus Machine learning, Data science, Mobile development, DevOps, Cybersecurity, DSA, System design, Interview preparation and more), or choose "Other (type your own)" for a custom category of 2 to 30 characters (stored as `c:<name>`). The home page and footer keep the 5 main topics.
- **Messages:** `/admin/messages` sends a notice to all campus ambassadors, all interns (by internship-code email) and/or chosen people. Each recipient gets a notification "Notice from Akhilendra: <title>" that opens the full message at `/me/notices/<id>/` (recipients only). Interns who have not signed in yet are shown and skipped. History of sent messages on the same page.
- **Events:** `/events/` (in the header) lists upcoming and past events; `/events/<id>/` shows the cover, India-time dates, place, description, a register button and Event structured data for Google. `/admin/events` adds, edits, hides and deletes events (title, subtitle, description, cover image cropped to 1200 × 630, link and button text, place, start and end). Ended events move to "Past events" by themselves.
- Migration `0011_notices_events`. Tests: `tests/event-time.test.ts` (5), `tests/e2e/notices-events.e2e.mjs` (30).

### 2026-11-26 · Interns and ambassadors page with admin management (D-044)

- Public `/people/`: "Our interns and campus ambassadors", with profile cards (photo, name, role, college, period, summary, highlight link, GitHub, LinkedIn, website). Edge-cached; refreshed on every change.
- Off by default: while the setting `people_page_open` is false the page returns 404. Turn it on or off from `/admin/people`.
- `/admin/people` (linked from `/admin` and the account menu): add, edit, hide/show and delete intern and ambassador profiles, upload photos, set the order. Optionally also list ambassadors assigned on `/admin/ambassadors` automatically (setting `people_auto_ambassadors`, on by default; same names are not repeated).
- Links are checked (https only; GitHub and LinkedIn cleaned up), photos must be uploads, all changes audited.
- Migration `0010_people`. Test: `tests/e2e/people.e2e.mjs` (22 checks).

### 2026-11-21 · Portfolio builder: Professional site and Basic templates

- **Professional site**: sticky menu with section links and a Contact button, large "Hi, I'm" intro with "View my work" and "Get in touch" buttons, photo in a soft shape, numbered project cards, experience timeline and a "Let's work together" contact section.
- **Basic**: plain single column, text links separated by dots, no banner, chips or buttons.
- The builder now has 14 templates. Browser test 30/30 (each template checked at desktop and phone width).

### 2026-11-20 · Portfolio website builder with Netlify and Vercel guide (D-043)

- `/students/portfolio-builder/`: build a personal portfolio site in the browser. 12 templates (Minimal, Developer dark, Sidebar, Project cards, Terminal, Split hero, Top menu, Magazine, Neon, Pastel, Professional, Sunset) with different layouts, fonts and heading styles.
- Customize colours: page background, text, secondary text, buttons and links, cards, top banner background and text. Button text switches between dark and white automatically for contrast. Reset to the template's colours.
- Reuse details from the resume builder in one click; photo (cropped square, embedded); live preview in a sandboxed frame; saved in the browser.
- Download a zip (`index.html` + `README.md`, built in the browser, no library) for Netlify Drop or Vercel, or just `index.html`. Optional "Built with TrutiAI" footer line (on by default).
- Step-by-step launch guide on the page: Netlify Drop, Vercel through GitHub, and `npx vercel`.
- Tests: `tests/portfolio.test.ts` (6), `tests/e2e/portfolio.e2e.mjs` (28, with a screenshot of every template).

### 2026-11-20 · DSA sheet: company-wise reports removed

- Removed the "Asked at <company>" reports, the company filter and `/api/dsa/companies` (owner decision: not useful). Migration `0009_drop_dsa_reports` drops the `dsa_reports` table.

### 2026-11-20 · DSA sheet with tracker, charts, badges and company-wise lists (D-042)

- `/students/dsa-sheet/`: 172 must-do problems across 18 topics, easy to hard, each linking to LeetCode (every link, title and difficulty checked against LeetCode; no paid-only problems).
- Tick solved, star to revise, search and filter by topic, level and status. Progress ring, Easy/Medium/Hard bars, current and best streak (India time), solves per week (12 weeks), per-topic bars and 25 badges (milestones, hard problems, topic masters, streaks), all computed from progress.
- Signed out, progress stays in the browser; after signing in it is merged into the account once and saved there (`/api/me/dsa`).
- Company-wise: signed-in students mark "Asked at <company>" (fixed list of 35 companies, one report per student, problem and company, 40 a day). The company filter lists reported problems, most reported first (`/api/dsa/companies`). No made-up company tags.
- `/me` dashboard: DSA section with solved count, streak, badges, difficulty bars and a weekly chart.
- Migration `0008_dsa_sheet` (`dsa_progress`, `dsa_reports`). Tests: `tests/dsa-sheet.test.ts` (5), `tests/e2e/dsa.e2e.mjs` (24).

### 2026-11-20 · Sign-in goes home; write page light by default; readable dark hovers

- Signing in without a destination now lands on the home page (was the write page). Links that say "Start writing" still go to the editor.
- The editor opens in the light theme even on dark-mode devices; dark is used only after the writer picks it with the moon button.
- Editor dark theme: hover backgrounds (`tint`, `tint-strong`) are dark too, so light text no longer disappears on hover; text on purple buttons is dark for contrast.
- New test `tests/e2e/theme.e2e.mjs` (5 checks, including contrast of every hovered button in dark mode).

### 2026-11-20 · Writer dashboard, ambassador codes, profile links and photo (D-041)

- `/me` is now a dashboard: this month's articles published, views, upvotes and comments (with all-time totals), and four bar charts for the last 12 months (India time). Charts are plain SVG drawn on the server (`BarChart.astro`), with a hidden table for screen readers.
- Campus ambassadors see their college, how many students from it have joined (profile college matches, any letter case, not counting themselves), how many joined this month, and a joins-per-month chart.
- Ambassador codes: on `/admin/ambassadors` the editor creates a one-time `AMB-XXXX-XXXX` code for an open college (copy button, replace). The student enters it under "Have a Campus Ambassador code?" on `/me` and becomes the ambassador; a reader becomes a writer straight away (the cached session cookie is cleared). Assigning by email still works. The admin table shows students joined per college.
- Edit profile: change or remove the profile photo (cropped to a square and shrunk to 400 px in the browser, uploaded as an avatar, any signed-in user, max 400 KB), GitHub and LinkedIn (username or URL, saved as a clean link), and college picked from the college list. An ambassador's college is locked to the college they represent. GitHub and LinkedIn show on the public writer page.
- Migration `0007_profiles_codes`: `colleges.ambassador_code` (unique), `user.github`, `user.linkedin`.
- `src/pages/api/me.ts` moved to `src/pages/api/me/index.ts`; new `POST /api/me/ambassador`.
- Tests: `tests/profile.test.ts`, `tests/e2e/dashboard.e2e.mjs` (24 browser checks).

### 2026-11-20 · Campus ambassadors (D-040)

- `/admin/ambassadors` (linked from `/admin` and the account menu): add colleges one per line (optionally `Name | City | State`, up to 1,000 at a time), assign one ambassador per college by their Google email, mark certificates sent, remove ambassadors, delete open colleges. One ambassador per college and one college per ambassador are enforced by the database.
- Ambassadors get a **Campus Ambassador · college** badge on their public writer page and on `/me`, a notification, and their profile college filled in.
- Public `/students/campus-ambassadors/`: the role, benefits (certificate, name on the site, internship priority), how to get in touch (email; recruitment is on LinkedIn), current ambassadors with their colleges, and colleges still looking for one, grouped by state. Linked from the Students hub.
- Migration `drizzle/0006_colleges.sql`. Tests: `tests/ambassadors.test.ts` (2), `tests/e2e/ambassadors.e2e.mjs` (22).

### 2026-11-20 · Resume builder: ten templates, colours and section order

- Seven new templates: **Executive** (serif, capitalised name, double rule), **Minimal** (no rules, airy), **Developer** (monospace `// headings`), **Engineer** (coloured bar beside headings), **Academic** (serif, short underlines), **Elegant** (serif, centred headings, coloured name) and **Bold** (large name, headings on a light colour band), plus Classic, Modern and Compact. All single-column with real text.
- Students can pick an accent colour (purple, navy, teal, green, maroon, charcoal) for the six colour templates, and put experience before projects. Choices are saved with the resume.
- The renderer is now a set of style options (`src/lib/resume-pdf.ts`); tests cover every template with every colour (unit 19, browser 29).

### 2026-11-20 · Resume builder (D-039)

- `/students/resume-builder/`: fill in a form, see the real PDF update as you type, pick **Classic** (serif, centred), **Modern** (sans-serif, purple headings) or **Compact** (tighter, fits more on one page), and download the PDF. Single-column layouts with selectable text and clickable links (ATS-friendly). No sign-up; the resume is saved only in the browser and never uploaded.
- Warns when the resume runs past one page, and when it contains characters the PDF fonts cannot show (for example Hindi). Phones get an "Open preview" link instead of an inline viewer.
- New dependency `pdf-lib` (loaded only when a preview or download is made); lock file regenerated.
- Added to the Students hub and the tool side panel. Tests: `tests/resume.test.ts` (10), `tests/e2e/resume.e2e.mjs` (17).

### 2026-11-20 · Students section with free tools (D-038)

- New `/students/` hub (linked as "Students" in the header and footer) with three free tools that run in the browser, need no sign-in and work on phones:
  - `/students/attendance-calculator/`: attendance, classes you can miss at a target (75% by default), classes needed to recover, and a plan for the classes left this semester.
  - `/students/cgpa-calculator/`: credit-weighted SGPA from subjects (UGC 10-point grades) and CGPA from semesters; entries are remembered in the browser.
  - `/students/cgpa-to-percentage/`: CGPA × 10, VTU's (CGPA − 0.75) × 10, CGPA × 9.5 and a custom multiplier, with a note to use the university's own rule.
- Each tool page has a worked example, visible FAQs and FAQ, tool and breadcrumb structured data. The maths is in `src/lib/student-tools.ts` with unit tests.
- New tests: `tests/student-tools.test.ts` (12) and `tests/e2e/students.e2e.mjs` (21).

### 2026-11-20 · Docs: how TrutiAI was built

- New `docs/HOW-IT-WAS-BUILT.md`: what was built from 12 to 19 November, how each Cloudflare service, GitHub and every framework is used, the main flows (reading, community publishing, editorial publishing, images, deploys, internships) and the free-tier limits.

### 2026-11-19 · robots.txt no longer blocks writer profiles

- `Disallow: /write` matched every path starting with "write", so Google could not crawl writer profiles (`/writer/<handle>/`), which Search Console reported as "Blocked by robots.txt". Rules now end in `/` or `$` (`/write/`, `/write$`, `/search/`, `/search$`).

### 2026-11-17 · Search engine fixes: redirects for removed pages, clean sitemap

- Permanent (301) redirects for addresses Google still has: `/blog/welcome-to-trutiai/` → `/about/`, `/og/welcome-to-trutiai.png` → `/og-default.png`, `/tag/meta/` and `/tag/announcements/` → `/articles/` (`src/lib/legacy.ts`; add a line there whenever a public page is removed).
- Sitemap no longer lists private pages (`/me/…`, `/signin/`), the hidden programme pages, the redirected addresses, or author pages while there are no editorial articles. It had 21 URLs, several of them errors or noindex; it now has 12 clean ones. Community articles stay in `sitemap-community.xml`.

### 2026-11-16 · Welcome article fully removed; community articles on the home page

- Top 10 skips editorial articles that no longer exist (the welcome article was still listed from its view counts). Its leftover statistics row was deleted from the production database.
- Home page: new "From the community" section (server island `src/components/LatestCommunity.astro`) with the latest 6 community articles, shown only while `community_open` is true. With no articles at all it shows the "first articles are on their way" notice.

### 2026-11-16 · Fix: private previews leaked into the edge cache

- When the author or an admin opened a hidden community article (community closed), the 10-minute edge cache stored that private page and served it to every visitor. `cachedPage` now skips any response marked `private` or `no-store`.
- New test `tests/e2e/private-cache.e2e.mjs` (3 checks).

### 2026-11-16 · India time everywhere; one "Published" per article

- Fixed: times on server-rendered pages (notifications, admin, My articles, saved, comments, article dates) were in UTC, 5½ hours behind. They now use India time (`Asia/Kolkata`). Editorial Markdown dates (`pubDate`, `updatedDate`) also use the India calendar day.
- Fixed: editing a live article sent it through review again and announced it as "Published" a second time (notification and email). It now says "Your changes are live" (email subject "Updated: …").
- New test `tests/e2e/notifications.e2e.mjs` (4 checks).

### 2026-11-16 · Editor: inserting an image keeps your place

- Fixed: after inserting an image (or a link), the cursor jumped to the top of the article. The dialog returned focus with a plain DOM `focus()`, which puts the caret at the start; it now uses the editor's own focus, which restores the saved cursor, without scrolling.
- Fixed: the new image stayed selected, so the next keystroke replaced it with text. The cursor now moves to the line below the image (a new empty line is added when the image is last).
- New test `tests/e2e/image-cursor.e2e.mjs` (9 checks: toolbar, "/" menu, last block, cancel).

### 2026-11-16 · Tighter article spacing; no file names under images (D-035)

- Article body spacing tightened in the editor and on published pages: paragraphs 0.85em, dividers 1.5em, list items 0.2em with no extra paragraph gap inside items, tables with compact cells and no paragraph margins inside cells, smaller gaps around headings, quotes, code and images.
- Images: the description (alt text) is no longer pre-filled from the file name, and community articles no longer print the description as a visible caption under the picture. Alt text is still required for accessibility and search.
- Tests: the editor, images and publish tests type a description; the publish test waits for the server reply instead of a background listener (it could miss it).

### 2026-11-16 · Brighter design, live search, account menu, new emails (D-034)

- **Colours:** white page instead of cream, with lavender tint bands (`--color-tint #f6f4fc`, `--color-tint-strong #ece8f9`) and the purple accent; ink `#1f1d29`, muted `#5c596b`, lines `#e6e3ef`.
- **Home page redesigned:** hero with the brand emblem, "Browse by topic" cards with icons and descriptions, featured and latest articles (or a short notice while there are none), and a purple "Start writing" band. New footer with topics, site links, policies and both emails. `BaseLayout` gained a `full` option for full-width pages.
- **Header search box:** type to see up to 6 matching articles instantly (new `/api/search`, edge-cached); Enter or "See all results" opens `/articles/?q=`. On phones the search icon opens a full-width search field. Press `/` to jump to search. Article search logic moved to `src/lib/articles.ts`, shared by `/articles` and `/api/search`.
- **Account area:** signed out shows "Write" and a "Sign in" button. Signed in shows the avatar with an unread badge; hovering (or tapping) opens a menu with My articles, Write, Notifications, Saved, Profile settings, the admin pages for admins, and Sign out. Names are now inserted as text, not HTML.
- Sign-in page says "Sign in or create an account".
- **Removed** the welcome post and its cover image. The 404 page searches `/articles/`.
- **Emails:** main address `akhilendrad@trutiai.in` (shown everywhere, receives contact-form messages and reader reports via `CONTACT_TO`); `trutiai@proton.me` shown alongside it on Contact, About, Privacy and the footer.
- Tests: the report check now uses a community article the test publishes; editor test uses `public/og-default.png` as its sample image; programme test checks the live search.

### 2026-11-16 · New brand: purple and cream, TrutiAI logo and favicon (D-033)

- Colours: accent green → purple `#6a5cb1` (hover `#574a98`); page background → cream `#f0ede6`, cards `#f8f6f1`, lines `#ddd8cd`; grey text darkened to `#625e57` so it stays above 4.5:1 contrast on cream. Status chips that were green now use the purple accent. Editor dark mode accent is a light purple.
- Logo in the header and footer (`public/logo.svg`, the owner's logo with its white parts drawn in the ink colour for light backgrounds; the original is kept as `public/logo-white.svg`).
- Favicon from the owner's design: `public/favicon.svg` (dark emblem on light browser tabs, white on dark ones), new `favicon.ico` (16/32/48) and `apple-touch-icon.png`.
- Share images: the default share image, the default cover and every article's generated share image use the logo, cream background and purple bar. `npm run brand` (`scripts/render-brand.mjs`) regenerates the PNGs.
- Removed things that read as placeholder or machine-made: the placeholder author bio (replaced with a factual one), the two sample draft articles, the "Written by people, edited by people" footer line, an emoji on writer pages, and the "meta" tag on the welcome post (now "announcements"). The monogram avatar is purple until a real photo is added.

### 2026-11-16 · Internship codes (D-032)

- **`/admin/internships`** (big "Internships" button at the top of `/admin`): add an intern with name and Google email to get a unique code (`INT-XXXX-XXXX`); the intern can write at once (or on first sign-in). Interns are grouped as Ready for certificate, In progress and Certificate sent, with their articles and a published count against the target (`internship_articles`, default 3). "Mark certificate sent" after you email it. A ready-to-copy welcome message is on the page.
- **Editor:** an "Internship code" box above "Submit for review". A wrong code, or another person's code, blocks submitting with a clear message; only the code owner's own articles count.
- Interns are recruited and given projects off-site (LinkedIn, email): the internship application form on `/join-us` and `/api/apply` were removed; `/join-us` now points to LinkedIn and email.
- Fixed: announcements to more than 25 people failed (D1 allows 100 values per statement); batches are now 20 rows. Queries with long id lists (explore page, saved articles, competition refresh, reward ledger, community tag pages) now run in chunks or as subqueries so they keep working past 100 items (`src/lib/db/chunk.ts`).
- Migration `drizzle/0005_intern_codes.sql`: table `intern_codes`, column `posts.intern_code`.
- New test `tests/e2e/internship.e2e.mjs` (18 checks).

### 2026-11-16 · Editor: choose the table size

- The Table button (toolbar and "/" menu) now opens a dialog: rows (1 to 50), columns (1 to 10) and a "First row is a header" checkbox, with a small preview. It remembers the last size used in the session. Rows and columns can still be added or removed later from the table menu.
- New test `tests/e2e/table.e2e.mjs` (9 checks); `editor.e2e.mjs` updated for the dialog.

### 2026-11-16 · Campus Writers Programme and reader features (D-031)

- **Explore page** `/articles`: search across title, summary, text, tags and writer; filter by topic and several tags; sort by newest, most upvoted, most viewed; 12 per page. Linked as "Explore" in the header.
- **Readers:** Save (bookmark), Share and Copy link under every article; `/me/saved`; take back an upvote ("Undo"); writers can no longer upvote their own article; edit and delete your own comments (edits are checked again; a deleted comment with replies keeps its place).
- **Notifications** (`/me/notifications`, count on `/me`): article decisions, comments and replies on your articles, rewards, results and announcements.
- **Profiles:** optional college and interests; writer pages show article and raise totals and competition placings.
- **Campus Writers Programme**, behind the `programme_open` switch (off by default, admins can preview): `/campus-writers`, `/join-us` with an internship application form, `/leaderboard`, `/reward-policy` (built from the live settings).
- **Rewards:** ₹200 first-article reward credited once as pending; monthly competition with editor scores (accuracy, depth, originality, clarity) plus genuine upvotes, one prize per writer, ₹1,000 cap with automatic cut, tie-breaking; suspicious-vote flags (young accounts, single-writer voters); reward ledger (pending, confirmed, paid with reference, cancelled, adjustments). Payment details are never stored on the site.
- **Programme admin** `/admin/programme`: switch and rules, money overview, competition steps (refresh, score, finalise, reopen, publish), ledger actions, applications, announcements. Exports for rewards and applications. All actions audited.
- Migration `drizzle/0004_programme.sql`: tables `bookmarks`, `notifications`, `competitions`, `competition_entries`, `rewards`, `applications`; columns `user.college`, `user.interests`, `comments.edited_at`.
- New test `tests/e2e/programme.e2e.mjs` (33 checks).

### 2026-11-16 · Fix: promoted writers still saw "Writing is invite-only"

- Writer checks (`/write`, saving, image upload, AI summary) now use `canWrite()` in `src/lib/auth.ts`. For readers it re-reads the role from the database, because the sign-in cookie caches the role for 5 minutes, so an admin promotion now works at once.
- Readers who signed up while writing was invite-only become writers automatically once `community_invite_only` is set to false or their email is invited.
- New test `tests/e2e/writer-access.e2e.mjs` (5 checks).

### 2026-11-16 · Essential improvements (reliability, editorial flow, admin)

Reviewed the "Essential Product Improvements" list against the code (D-030). Most of it already existed; these were missing and worth building now.

**Added**
- Editor: **Version history** (clock button): lists the last 20 saved versions and restores one; the current state is kept first, so a restore can be undone.
- Editor: **conflict protection**. Every save carries the version it started from; a save from an out-of-date tab or device is refused and the writer chooses "Load the latest" or "Keep mine". Autosave pauses until then.
- **Technical details** (optional, settings panel): difficulty, languages and frameworks, versions, tested on, code repository, last verified date. Shown in a box above the article on `/blog/` and `/p/` pages, and written into the Markdown front matter of editor-published articles.
- **Report a problem** on articles: readers pick a reason (code does not work, outdated, incorrect, broken link, spam, copied, harmful, other) and add details. Technical reports never hide an article; they email the editor and the community author (when Resend is set up).
- **My articles** rebuilt: totals (published, views, raises, comments, words), sections (needs attention, drafts, in review, scheduled, published, hidden, trash), Withdraw, Delete to trash (30 days), Restore, and a public profile form (name, bio, website shown on the writer page).
- Admin: **Request changes** (new `changes_requested` status, writer is emailed and sees the note); reasons are required for rejecting and requesting changes; **audit log** of every admin action; **trash** with restore; **export** of articles, writers, reports and the audit log as JSON; **bulk invitations** (up to 50 emails); one-click **emergency switches** to pause submissions or comments (`submissions_open`, `comments_open`).
- `npm run db:backup`: full production database export to `backups/` (git-ignored). SETUP-GUIDE §16 covers backups and restore.
- Migration `drizzle/0003_essentials.sql`: `posts.tech_meta`, `posts.version`, `user.website`, `audit_log` table.
- `tests/e2e/essentials.e2e.mjs` (33 checks).

**Fixed**
- A save without an address no longer gets the address "post" (a second untitled draft showed "address already taken").
- The hourly cleanup deleted any draft untouched for 180 days, not just untitled ones as documented; it now only deletes untitled drafts.
- The admin queue's "Trust writer" button called an action that did not exist; it now sets the trusted role.

### 2026-11-16 · Editor step E: publish your articles from the editor

**Added**
- "Publish to blog" for the admin: validates, converts the article to Markdown and commits it to `src/content/posts/`; the site rebuilds and the article is live at `/blog/<url>/` in 2 to 3 minutes, on the home page, topics, RSS, sitemap and search. "Update article", "Unpublish", "Publish again".
- Scheduling with a date and time; the cron runs every 15 minutes and publishes due articles.
- Content schema: `coverUrl` (uploaded covers), `seoTitle`, `category`; blog pages and cards render uploaded covers and use the SEO title.
- `drizzle/0002_step_e_scheduling.sql`, `POST /api/editorial`, `src/lib/{markdown,github,editorial}.ts`, tests, SETUP-GUIDE §15 (GitHub token).

**Changed**
- Admin articles are editorial and never go through community moderation; community pages list only community posts.
- Cron: `*/15 * * * *` (hourly jobs still run once an hour).


### 2026-11-16 · Plan change

- Step D (AI writing assistant) dropped by the owner: no AI writing in the article body (D-028). The AI summary in the settings panel stays.


### 2026-11-16 · Editor step C completed: import images by URL

**Added**
- "Import from URL" in the image and cover dialogs copies the image to TrutiAI (crop, compress, upload) instead of linking to it; GIF accepted (converted to WebP). Linking as-is is offered only if an import fails.
- `GET /api/media/import` with address checks, public-only fetching, redirect re-checks, timeout and an 8 MB cap; unit tests (`tests/media.test.ts`) and `tests/e2e/images.e2e.mjs`.


### 2026-11-16 · Editor step B: article settings

**Added**
- AI summary: "Generate with AI" / "Regenerate", automatic first summary at 300 words, silent refresh of AI summaries after big rewrites, a "refresh?" note (never an overwrite) for hand-written summaries, confirmation before replacing a hand-written one, length guidance (120 to 160).
- Search result preview, SEO title (60-character guidance), editable URL slug (follows the title until edited, locked after publishing), category (one of the five site topics, required to submit), admin-only Featured.
- Community pages: SEO title in `<title>` and share cards, category label and breadcrumb, category filter, featured posts pinned first.
- Migration `0001_step_b_seo_fields`; `POST /api/ai/summary`; unit and browser tests.

**Changed**
- gpt-oss output budget raised to 900 tokens for summaries and the moderation quality step (hidden reasoning used up the old budget).
- `posts.ts` line endings normalised.


### 2026-11-16 · Image uploads, 600-word minimum, toolbar fixes

**Added**
- Upload images from the device for the cover and the article body (picker, drag-and-drop, or paste into the article). Images are compressed in the browser; covers get a crop and zoom step at 1200 × 630. The image-URL option stays. Alt text is required.
- `POST /api/media` and `GET /media/<id>.<ext>`; files stored in KV until R2 (D-023).
- Word-count progress bar toward the minimum in the editor.

**Changed**
- Minimum article length raised from 300 to 600 words; no maximum (D-024). Community guidelines and the content check updated; the check now fails editorial posts under 600 words.
- Cover image field accepts uploaded `/media/` paths; moderation sends absolute image URLs to the image check.

**Fixed**
- Toolbar scrolled sideways into blank space: tooltips now render outside it.
- Toolbar and settings panel slid under the editor top bar while scrolling: they now stick below it.


### 2026-11-16 · Editor redesign, step A

**Added**
- New block editor in `src/islands/editor/` replacing `src/islands/Editor.tsx`: sticky left rail (headings H2-H4, paragraph, bold, italic, underline, strike, highlight, inline code, lists, quote, code block with language picker, link, image by URL, table, divider, undo/redo, move/duplicate/delete block, templates, shortcuts), selection bubble, "/" block menu, block handle with drag-and-drop, table and code context bars, seven templates, live stats, Write/Split/Preview modes (preview uses the server renderer), focus mode, editor dark theme, status chip with editor feedback, confirmations, keyboard shortcuts dialog, mobile layout (bottom rail, settings sheet).
- Local draft recovery: every change is kept in the browser and offered back if a save failed or the tab closed.
- Renderer and sanitizer support underline (`<u>`), highlight (`<mark>`) and tables; unit test added (11 tests).
- `tests/e2e/editor.e2e.mjs` (Playwright) and `test-results/` in `.gitignore`.
- `BaseLayout` `wide` option; `#site-header` / `#site-footer` ids (focus mode hides them).

**Changed**
- Autosave: 2 s after typing stops (at most 30 s apart) and writes only the post row; tags only when changed; a revision at most every 5 minutes (was about 10 D1 writes per save).

**Fixed**
- Endless re-render that froze the editor on the first keystroke (D-021).
- `/` menu no longer rebuilds its list on hover.

### 2026-11-15 · Phase 3: community publishing behind the flag

**Added**
- Data layer: `src/lib/db/schema.ts` (Drizzle, D1), `drizzle/0000_init.sql`, `src/lib/db/settings.ts` (runtime settings with defaults and 60 s cache), `drizzle.config.ts`.
- Auth: `src/lib/auth.ts` (Better Auth + Drizzle adapter, Google, roles, invite-only, dev login), `src/pages/api/auth/[...all].ts`, `src/middleware.ts` (session, route protection, edge cache for public community routes), `src/pages/signin.astro`, `src/pages/me/index.astro`, `src/pages/api/me.ts`.
- Writing: `src/islands/Editor.tsx` (Tiptap on Preact), `src/pages/write/index.astro`, `src/pages/write/status/[id].astro`, `src/pages/api/posts.ts`, `src/pages/api/posts/[id]/status.ts`, `src/lib/content.ts` + `src/lib/render-doc.ts` (DOM-free Tiptap JSON → sanitised HTML), `src/lib/turnstile.ts`.
- Moderation: `src/lib/moderation/{types,rules,harmful,quality,parse,decide,index}.ts`, the real `ModeratePost` Workflow in `src/worker.ts`, `src/lib/email.ts` (Resend), `src/cron/hourly.ts` (Top 10 → KV, purges, stale drafts).
- Community: `src/lib/community.ts`, `src/lib/cache.ts`, `src/components/{CommunityCard,CommentList}.astro`, `src/islands/{CommentForm,RaiseButton,ReportButton}.tsx`, pages `/community`, `/p/[slug]`, `/writer/[handle]`, `/top`, `/sitemap-community.xml`, APIs `/api/comments`, `/api/raise`, `/api/view`, `/api/report`.
- Admin: `src/pages/admin/index.astro`, `src/pages/api/admin/action.ts`.
- Tests: `vitest.config.ts`, `tests/render-doc.test.ts`, `tests/moderation.test.ts`; scripts `test`, `deploy` (migrations + deploy), `db:generate`, `db:migrate:local`.
- Editorial posts now have comments, raises, report and the view beacon (interaction id `editorial:<slug>`); header shows the signed-in state; `robots.txt` lists the community sitemap.

**Changed**
- `astro.config.mjs`: Preact `compat: true` (Tiptap's React bindings).
- `wrangler.jsonc`/types: no new bindings; secrets listed in `.dev.vars.example` (`SITE_URL` and `AUTH_DEV_LOGIN` are local-only overrides).

**Fixed during the build**
- `@tiptap/html` needs a DOM (and its server build needs Node `vm`), neither of which exists in Workers: replaced with a small deterministic renderer (D-016).
- Node prerender cannot load `cloudflare:workers`: middleware and the comments island import the runtime lazily (D-003).
- Better Auth marks cookies Secure when `SITE_URL` is https: local `.dev.vars` overrides `SITE_URL` (D-017).

**Deployed**
- Live on trutiai.in after regenerating `package-lock.json` (the Windows-generated lock again lacked Linux optional packages; rule: after adding packages, run `rm -rf node_modules package-lock.json && npm install --include=optional` before pushing). Owner applied the D1 migration and set the auth secrets.

**Verified (local preview, 2026-11-15)**
- Full submit → Workflow run in about 5 s with all five steps logged; community pages cached and purged as designed; raise cap; view counts; comment moderation (publish and reject); Top 10 via cron; admin gating and actions; 10 unit tests green; production build green.


### 2026-11-12 · Phase 0 complete: live on trutiai.in

**Deployed**
- Workers Builds connected to github.com/akhil6174/blog; first successful deploy after (1) regenerating the lock file, (2) renaming the Worker to `trutiai`, (3) deleting GoDaddy's parking A and www CNAME records so the custom domains could be created.

**Verified (live)**
- 14 routes return 200 on both `trutiai.in` and `www`, unknown path 404, `/api/health` all true, static pages served from Cloudflare cache.

### 2026-11-12 · Phase 1: foundation site

**Added**
- Content collections (`src/content.config.ts`): `posts` with a strict schema (title, description 50-160 chars, tags 1-5, cover requires alt) and `authors`; one welcome post, two draft sample posts, the author profile.
- Pages: home with featured + latest + pagination, `/page/[page]`, `/blog/[slug]`, `/topics`, `/tag/[slug]`, `/author/[handle]`, `/search` (Pagefind), 404, About, Contact, Privacy, Terms, Disclaimer, Editorial policy, Community guidelines.
- Components: Header, Footer, PostCard, AuthorCard, AdSlot (renders nothing until `ADS_ENABLED=true`), TableOfContents, Pagination; `PageLayout` for text pages.
- SEO: `BaseLayout` emits canonical, robots, Open Graph, Twitter, article dates, JSON-LD; `src/lib/seo.ts` builders; RSS at `/rss.xml`; sitemap filter; `robots.txt` sitemap line; build-time share images via `astro-og-canvas` at `/og/<slug>.png`; `public/og-default.png`.
- `POST /api/contact`: honeypot, Turnstile verification, Resend delivery, clear 503 when not configured.
- `scripts/check-content.mjs` (`npm run check:content`): word counts, missing description/alt, heading order, internal links, thin tags.
- `wrangler.jsonc` vars: `ADSENSE_CLIENT`, `ADS_ENABLED`, `CONTACT_TO`. Pagefind runs as `postbuild`.
- Placeholder images: `src/assets/images/cover-default.png`, `avatar-akhil.png`.
- SETUP-GUIDE §13: Cloudflare Email Routing for `hello@trutiai.in`.

**Changed**
- `src/lib/site.ts`: domain, contact addresses, topics list, legal "last updated" date.
- `global.css`: Typography plugin colours mapped to tokens; `prose-article` utility styles headings, code, tables.

**Verified (local preview, 2026-11-12)**
- 20 routes return the expected status (all 200, unknown path 404); article head has canonical, robots, OG image, published time; JSON-LD contains Article, Person, Organization, BreadcrumbList; `/og/welcome-to-trutiai.png` renders; `/api/contact` returns 503 with guidance while Resend is unconfigured; Pagefind indexes article bodies only.

**Fixed**
- Share image route renamed to `[...slug].ts`: `astro-og-canvas` appends `.png` itself, so the earlier name produced `.png.png`.
- First Workers Builds run failed with `npm ci` "Missing: @emnapi/core ... from lock file": the lock file generated incrementally on Windows lacked the nested dependencies of the wasm fallback packages (sharp, rolldown, Tailwind oxide). Regenerated `package-lock.json` from scratch with `--include=optional`; `npm ci --dry-run` now passes. If this recurs after adding packages on Windows, run `rm -rf node_modules package-lock.json && npm install --include=optional`.
- Worker renamed from `tech-blog` to `trutiai` in `wrangler.jsonc` to match the Workers Builds project name; Workers Builds rejects deploys when the two differ.


### 2026-11-12 · Phase 0: real Cloudflare resources wired

**Changed**
- `wrangler.jsonc`: real D1 `database_id` and KV `id` pasted; `ADMIN_EMAILS` set to the owner's Gmail; `SITE_URL` set to `https://trutiai.in` (also the default in `astro.config.mjs`).
- `src/lib/site.ts`: site name set to `TrutiAI` after the domain.
- First commit pushed to https://github.com/akhil6174/blog.

**Verified**
- `/api/health` with the account logged in: D1, KV, AI and Workflow all `true`.

### 2026-11-11 · Phase 0: project setup

**Added**
- Astro 7 project scaffolded (`npm create astro` minimal template) with the Cloudflare adapter 14, Tailwind v4 + Typography plugin, Preact and the sitemap integration.
- `wrangler.jsonc` with every binding the plan needs: D1 `DB`, R2 `MEDIA`, KV `CACHE`, Workers AI `AI`, Workflow `MODERATION` (class `ModeratePost`), hourly cron trigger, static assets, and non-secret `vars` (`SITE_URL`, `AI_MODEL_DEFAULT`, `AI_SAFETY_FALLBACK_MODEL`, `ADMIN_EMAILS`).
- `src/worker.ts`: custom Worker entry that re-exports Astro's handler, adds a `scheduled` cron handler and a stub `ModeratePost` Workflow (two steps, returns `unsure`).
- `GET /api/health`: on-demand route reporting D1, KV, R2, AI and Workflow binding status.
- `src/layouts/BaseLayout.astro`, `src/lib/site.ts` and a placeholder home page using the design tokens.
- Design tokens in `src/styles/global.css` (`@theme`): page, surface, ink, muted, line, accent colours; serif/sans/mono stacks; 680 px measure; `prose-article` utility.
- `public/robots.txt` allowing all crawlers (including `Mediapartners-Google`) and blocking `/api`, `/admin`, `/write`, `/drafts`, `/search`.
- `.dev.vars.example` listing every secret the later phases need; `.gitignore` excluding secrets and build output.
- `.claude/launch.json` so the desktop app can start `npm run preview` / `npm run dev`.
- Project tracking: `CLAUDE.md`, `docs/DECISIONS.md` (D-001 to D-012), `docs/PROGRESS.md`, `docs/ARCHITECTURE.md`, `docs/FILES.md`, this changelog, and a rewritten `README.md`.

- `docs/SETUP-GUIDE.md`: platform-by-platform registration guidebook with a credentials vault table (which value comes from where and goes where).
- `wrangler.jsonc` vars: `TURNSTILE_SITE_KEY` and `CF_WEB_ANALYTICS_TOKEN` placeholders (public values; secrets stay in `.dev.vars` / `wrangler secret`).

**Changed**
- R2 `MEDIA` binding and its health check removed until Phase 3 (D-013); enabling R2 needs a card on file and nothing before Phase 3 uses it.
- `astro.config.mjs`: `site` from `SITE_URL`, `output: 'static'`, adapter `imageService: 'compile'` and `prerenderEnvironment: 'node'`, sitemap filter for private routes.

**Fixed**
- `/api/health` first returned 500: Astro 6+ removed `Astro.locals.runtime.env`. Bindings are now read with `import { env } from 'cloudflare:workers'` (this is the convention for every route from now on).

**Verified**
- `npm run build` succeeds and emits `dist/client` (static) and `dist/server` (Worker).
- Local preview: `/` renders (200); `/api/health` reports D1, KV, R2 and Workflow reachable in the local emulator; `robots.txt` and `sitemap-index.xml` served. Details in PROGRESS.md.
- `git init` on branch `main`; nothing committed yet.

**Known limitations (expected at this stage)**
- D1 `database_id` and KV `id` are placeholders until the resources are created with Wrangler (owner task).
- `npm run dev` / `npm run preview` need `npx wrangler login` once because the Workers AI binding proxies to Cloudflare.
- The moderation Workflow is a stub; Phase 3 implements the five real steps.
