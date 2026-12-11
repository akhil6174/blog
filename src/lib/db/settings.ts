/**
 * Runtime settings stored in D1 (`settings` table), editable from /admin without a redeploy.
 * Defaults live here so the site works on an empty table. Reads are cached per isolate for 60 s.
 */
import { eq } from 'drizzle-orm';
import { env } from 'cloudflare:workers';
import { db, settings } from './index';

export const SETTING_DEFAULTS = {
  community_open: 'false', // community publishing visible to the public
  submissions_open: 'true', // emergency switch: false = nobody can submit community articles
  comments_open: 'true', // emergency switch: false = no new comments anywhere
  community_invite_only: 'true', // while false/true: only users with role >= writer who were invited can write (Phase 3 testing)
  ai_quality_model: env.AI_MODEL_DEFAULT || '@cf/openai/gpt-oss-20b',
  ai_safety_fallback_model: env.AI_SAFETY_FALLBACK_MODEL || '@cf/meta/llama-guard-3-8b',
  min_words: '600', // AdSense thin-content guard; there is no maximum
  max_external_links: '5',
  quality_publish_min: '40', // below this -> pending_review
  quality_index_min: '70', // index_allowed when >= this and words >= index_min_words
  index_min_words: '600',
  posts_per_day_new: '1', // accounts younger than 24 h
  posts_per_day: '3',
  posts_per_day_trusted: '10',
  reports_to_hide: '3',
  views_sample_threshold: '20000',
  invited_emails: '', // comma-separated; these become writers on first sign-in even when invite-only
  // Campus Writers Programme (src/lib/programme.ts). Hidden until programme_open is true.
  programme_open: 'false',
  programme_start: '', // YYYY-MM-DD
  programme_end: '', // YYYY-MM-DD
  reward_first_article: '200',
  reward_prizes: '700,300,300,300,300,100,100,100,100,100',
  reward_cap: '1000',
  competition_weights: '30,25,20,15,10',
  // Internships (src/lib/internship.ts). Interns are recruited off-site (LinkedIn, email).
  internship_articles: '3',
  // Public /people/ page (src/lib/people.ts): off until the owner turns it on.
  people_page_open: 'false',
  people_auto_ambassadors: 'true', // also list ambassadors assigned on /admin/ambassadors/
  products_page_open: 'false', // public /products/ page (products and services); off until the owner turns it on
  products_stats: '[]', // JSON [{ label, value }] shown as counters under the services on /products/
} as const;

export type SettingKey = keyof typeof SETTING_DEFAULTS;

type Cache = { at: number; values: Record<string, string> };
let cache: Cache | undefined;
const TTL = 60_000;

export async function getSettings(): Promise<Record<SettingKey, string>> {
  if (cache && Date.now() - cache.at < TTL) return cache.values as Record<SettingKey, string>;
  const rows = await db().select().from(settings);
  const values: Record<string, string> = { ...SETTING_DEFAULTS };
  for (const r of rows) values[r.key] = r.value;
  cache = { at: Date.now(), values };
  return values as Record<SettingKey, string>;
}

export async function getSetting(key: SettingKey): Promise<string> {
  return (await getSettings())[key];
}

export async function getSettingBool(key: SettingKey): Promise<boolean> {
  return (await getSetting(key)) === 'true';
}

export async function getSettingInt(key: SettingKey): Promise<number> {
  return Number.parseInt(await getSetting(key), 10);
}

export async function setSetting(key: SettingKey, value: string): Promise<void> {
  await db()
    .insert(settings)
    .values({ key, value, updatedAt: new Date() })
    .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: new Date() } });
  cache = undefined;
}

export function invalidateSettingsCache() {
  cache = undefined;
}

export const SETTING_HELP: Record<SettingKey, string> = {
  community_open: 'true = community posts are public, listed and linked. false = only the admin and the author can see them.',
  submissions_open: 'Emergency switch. false = writers can keep drafting, but nobody can submit articles for review.',
  comments_open: 'Emergency switch. false = no new comments on any article; existing comments stay visible.',
  community_invite_only: 'true = only users the admin promoted to writer can open /write. false = anyone signed in can write.',
  ai_quality_model: 'Workers AI model id for the spam/quality check. Change here when Cloudflare deprecates a model.',
  ai_safety_fallback_model: 'Workers AI model used for the harmful-content check only if OpenAI fails.',
  min_words: 'Minimum words before an article can be submitted (600 keeps every article long enough for AdSense and for indexing). There is no maximum.',
  max_external_links: 'Maximum outside links in a community post.',
  quality_publish_min: 'Quality score below this goes to the review queue instead of publishing.',
  quality_index_min: 'Quality score at or above this (and enough words) makes a community post indexable.',
  index_min_words: 'Minimum words for a community post to be indexable.',
  posts_per_day_new: 'Posts per day for accounts younger than 24 hours.',
  posts_per_day: 'Posts per day for writers.',
  posts_per_day_trusted: 'Posts per day for trusted writers.',
  reports_to_hide: 'Distinct reports that hide a post or comment until reviewed.',
  views_sample_threshold: 'Daily views above which the view beacon samples 1 in 5.',
  invited_emails: 'Comma-separated emails that become writers on first sign-in while writing is invite-only.',
  programme_open: 'true = the Campus Writers Programme is live: /campus-writers, /join-us, /leaderboard and /reward-policy are public and first-article rewards are credited. false = hidden (admins can still preview).',
  programme_start: 'First day of the programme (YYYY-MM-DD). Shown on the programme pages. Articles published before it earn no rewards.',
  programme_end: 'Last day of the programme (YYYY-MM-DD). Articles published after it earn no rewards.',
  reward_first_article: 'Rupees credited (as pending) when a writer’s first community article is published during the programme.',
  reward_prizes: 'Monthly prizes in rupees for positions 1, 2, 3 and so on, comma-separated.',
  reward_cap: 'Most a single writer can receive across the whole programme, in rupees (first-article reward and prizes together).',
  competition_weights: 'Score weights in percent: technical accuracy, quality and depth, originality, clarity, genuine upvotes. Must add up to 100.',
  internship_articles: 'Published articles an intern needs (with their internship code) before the certificate is due. /admin/internships highlights them.',
  people_page_open: 'true = the public /people/ page (interns and campus ambassadors) is visible. false = it returns 404. Manage it on /admin/people.',
  people_auto_ambassadors: 'true = /people/ also lists ambassadors assigned on /admin/ambassadors (besides profiles added on /admin/people).',
  products_page_open: 'true = the public /products/ page and the Products link in the header and footer are shown. false = the page returns 404. Manage it on /admin/products.',
  products_stats: 'Counters under the services on /products/, as JSON [{ "label": "Clients served", "value": "12" }]. Edit them on /admin/products; empty values are hidden.',
};
