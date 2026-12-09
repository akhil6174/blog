-- One-time content for the Products page (D-053): the RouteAlike product, four services, and the page switched on.
-- INSERT OR IGNORE: if an item with the same address already exists (added by hand), it is left as it is.
INSERT OR IGNORE INTO `offerings` (`kind`, `slug`, `name`, `tagline`, `summary`, `body`, `links`, `badge`, `price`, `cta_label`, `cta_url`, `published`, `sort`)
VALUES ('product', 'routealike', 'RouteAlike',
'Share cabs with verified students from your college: same route, same time, your choice.',
'RouteAlike helps college students share cabs with verified classmates going the same way. Free, and live for 107+ colleges across India.',
'## Share the ride, split the fare

RouteAlike helps college students share cabs with verified classmates going the same way.

## How it works
1. **Sign in with your college email**, so everyone you see is a verified student from your college.
2. **Add a trip**, for example campus to the railway station between 6 and 7 PM.
3. **See students whose route and time overlap** with yours.
4. **You choose who to travel with.** A pair forms when both agree, and a group takes someone new only when every member accepts.
5. **Plan in your group chat.** Each group gets its own chat to agree the meeting point.

## Built for safety and privacy
- Names stay hidden until both people tap **Show**.
- Same-gender groups.
- Reporting and blocking are built in.

## Free, and growing
RouteAlike is free and live for **107+ colleges across India**. It is built and run by TrutiAI.

Visit [routealike.in](https://routealike.in) to find a ride from your college.',
'[{"label":"Website","url":"https://routealike.in"}]',
'Free · Live', NULL, 'Open RouteAlike', 'https://routealike.in', 1, 10);
--> statement-breakpoint
INSERT OR IGNORE INTO `offerings` (`kind`, `slug`, `name`, `tagline`, `summary`, `body`, `badge`, `price`, `cta_label`, `cta_url`, `published`, `sort`)
VALUES ('service', 'hospital-automation', 'Hospital automation',
'Less paperwork and waiting, more time for patients.',
'Appointment booking and reminders, digital registration, queue updates, billing follow-ups and stock alerts, built around how your hospital or clinic already works.',
'## What we can automate
- **Appointments:** online and WhatsApp booking, automatic reminders, and easy rescheduling to reduce no-shows.
- **Registration:** digital patient forms filled before the visit, so the front desk types less.
- **Queues:** token and waiting-time updates sent to patients'' phones.
- **Documents:** drafts of routine letters and summaries for a doctor to review and sign. AI prepares; clinicians decide.
- **Billing and insurance:** reminders for pending payments and claim follow-ups.
- **Pharmacy and stock:** low-stock and expiry alerts.
- **Reports:** daily dashboards for patient numbers, collections and waiting times.

## How we work
1. **Understand** your current process by talking to your staff.
2. **Start small** with one department or workflow, and measure the time saved.
3. **Connect** to the software you already use where possible, instead of replacing everything.
4. **Train** your team and support them after launch.

## Patient data and safety
Patient data is handled with care: access only for the people who need it, records kept with your organisation, and designs that follow India''s data protection law. Our automation supports staff with administrative work; it does not give medical advice or make clinical decisions.

## Get started
[Tell us about your hospital or clinic](/contact/) and we will suggest where automation would help most.',
NULL, 'Contact us', 'Get in touch', '/contact/', 1, 10);
--> statement-breakpoint
INSERT OR IGNORE INTO `offerings` (`kind`, `slug`, `name`, `tagline`, `summary`, `body`, `badge`, `price`, `cta_label`, `cta_url`, `published`, `sort`)
VALUES ('service', 'restaurant-automation', 'Restaurant automation',
'More direct orders, less waste, happier regulars.',
'Direct ordering by QR code and WhatsApp, reservations, stock and wastage alerts, and repeat-customer campaigns, working alongside the billing system you already have.',
'## What we can automate
- **Direct ordering:** QR-code menus and WhatsApp ordering, so more orders come straight to you instead of through aggregator commissions.
- **Reservations:** table booking with confirmations and reminders.
- **Stock and wastage:** simple daily stock entry, low-stock alerts and wastage tracking.
- **Regular customers:** birthday offers, "we miss you" messages and feedback requests to people who have ordered before, with their consent.
- **Reviews:** replies to online reviews drafted for you to check and post.
- **Reports:** best and worst sellers, busy hours and daily sales in one view.

## How we work
1. **Visit and understand** your kitchen, counter and ordering flow.
2. **Pick one problem** that costs you the most (commissions, wastage or empty tables) and start there.
3. **Connect** to your existing billing system where possible, rather than replacing it.
4. **Set up, train your staff, and support** you after launch.

## Get started
[Tell us about your restaurant, café or cloud kitchen](/contact/) and we will suggest where to begin.',
NULL, 'Contact us', 'Get in touch', '/contact/', 1, 20);
--> statement-breakpoint
INSERT OR IGNORE INTO `offerings` (`kind`, `slug`, `name`, `tagline`, `summary`, `body`, `badge`, `price`, `cta_label`, `cta_url`, `published`, `sort`)
VALUES ('service', 'ai-enablement', 'AI enablement',
'Start using AI in your organisation, safely and usefully.',
'Find where AI genuinely helps, train your team, choose the right tools, and set up assistants that answer from your own documents, with clear rules for safe use.',
'## What we help with
- **Finding the right uses:** a short review of your work to find tasks where AI saves real time, and where it should not be used.
- **Team training:** practical workshops on using AI tools well: writing good prompts, checking answers, and protecting confidential information.
- **Choosing tools and models:** honest comparisons of options for your needs and budget, including free and open-source ones.
- **Assistants on your own documents:** a chat assistant that answers from your policies, manuals or knowledge base, and shows where each answer came from.
- **Preparing your data:** organising documents and data so AI tools can use them reliably.
- **Safe-use guidelines:** a simple policy for your staff on what can and cannot be shared with AI tools, and how results are checked.

## How we work
1. **Discover:** understand your goals, data and constraints.
2. **Pilot:** one small, measurable project in a few weeks.
3. **Review:** measure results honestly and decide what to scale.
4. **Hand over:** documentation and training so your team can run it.

## Get started
[Tell us what you would like AI to help with](/contact/) and we will suggest a first step.',
NULL, 'Contact us', 'Get in touch', '/contact/', 1, 30);
--> statement-breakpoint
INSERT OR IGNORE INTO `offerings` (`kind`, `slug`, `name`, `tagline`, `summary`, `body`, `badge`, `price`, `cta_label`, `cta_url`, `published`, `sort`)
VALUES ('service', 'ai-automation-production', 'AI automation for production',
'From a promising demo to automation you can rely on every day.',
'We design, build and run AI-powered workflows that handle real volume: document processing, email and ticket sorting, data extraction and integrations, with checks, monitoring and cost control built in.',
'## What we build
- **Document processing:** read invoices, forms and applications, extract the details, and send them where they belong.
- **Email and ticket sorting:** sort incoming requests, draft replies for a person to approve, and route urgent ones fast.
- **Data extraction and summaries:** turn long text into structured data and short summaries your team can act on.
- **Integrations:** connect AI steps to the systems you already use through their APIs.
- **Assistants with actions:** assistants that can look things up or start tasks, with limits on what they are allowed to do.

## Built for production
- **Checks and fallbacks:** outputs are validated, and anything uncertain goes to a person.
- **Human review** wherever a mistake would matter.
- **Monitoring:** quality, speed and failures are tracked, so problems are caught early.
- **Measured quality:** tested against real examples before launch and after every change.
- **Cost control:** the right model for each step, with caching and limits so costs stay predictable.
- **Security:** access only to the data each step needs, and secrets kept out of code.

## How we work
1. **Map the workflow** and where AI adds value.
2. **Prototype** on your real examples and measure accuracy.
3. **Build for production** with the checks above.
4. **Launch, monitor and improve**, with support after go-live.

## Get started
[Tell us about the process you want to automate](/contact/) and we will suggest how to approach it.',
NULL, 'Contact us', 'Get in touch', '/contact/', 1, 40);
--> statement-breakpoint
INSERT INTO `settings` (`key`, `value`, `updated_at`) VALUES ('products_page_open', 'true', unixepoch())
ON CONFLICT(`key`) DO UPDATE SET `value` = 'true', `updated_at` = unixepoch();
