/**
 * Fixes from the 28 Nov 2026 site diagnosis: titles without a doubled brand, /community/ kept out of search and
 * article links pointing to Explore, Topics listing community articles, Explore hiding empty topics, honest claims,
 * resume FAQ and example warning, homepage tools strip, editor image-description check and editing, college edit,
 * Updated date on articles, writer share image, privacy note on browser storage.
 * Run against `npm run preview` with dev login:  node tests/e2e/audit-fixes.e2e.mjs
 */
import { chromium } from '@playwright/test';
import { execSync } from 'node:child_process';

const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:4321';
const H = { origin: BASE };
const RUN = Date.now().toString(36);
const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail && !ok ? `  (${detail})` : ''}`); };
const b = await chromium.launch();
const anon = await b.newContext();
const html = async (path, ctx = anon) => (await ctx.request.get(`${BASE}${path}`)).text();
const admin = await b.newContext({ viewport: { width: 1280, height: 900 } });
await admin.request.post(`${BASE}/api/auth/sign-in/email`, { headers: H, data: { email: 'akhil6174dwivedi@gmail.com', password: 'localtest-password-1' } });
const post = async (path, data, ctx = admin) => { const r = await ctx.request.post(`${BASE}${path}`, { headers: H, data }); return { http: r.status(), ...(await r.json().catch(() => ({}))) }; };

// Titles
const about = await html('/about/');
check('About title not doubled', /<title>About TrutiAI<\/title>/.test(about), /<title>[^<]*/.exec(about)?.[0]);
check('other titles keep the brand once', /<title>Topics · TrutiAI<\/title>/.test(await html('/topics/')));

// Honest claims
const home = await html('/');
check('homepage no longer promises an editor reviews every article', !home.includes('every article is reviewed by an editor') && home.includes('automatic checks first'));
check('About no longer says all code has been run', !about.includes('the code has been run') && about.includes('Checked before publishing'));
check('homepage lists the student tools', home.includes('data-testid="home-tools"') && home.includes('/students/dsa-sheet/') && home.includes('/students/portfolio-builder/'));
check('privacy policy explains browser storage', (await html('/privacy/')).includes('Storage in your browser'));
check('campus page puts "sign in first" as step 1', /<li><strong>1\.<\/strong> <a href="\/signin\/"/.test(await html('/students/campus-ambassadors/')));

// Community kept out of search; Explore is the listing
check('/community/ is noindex', /<meta name="robots" content="noindex/.test(await html('/community/')));
check('/community/ not in the sitemap', !(await html('/sitemap-0.xml')).includes('/community/'));

// Resume
const resume = await html('/students/resume-builder/');
check('resume FAQ says ten templates', resume.includes('All ten templates') && !resume.includes('All three templates'));
const p = await (await b.newContext()).newPage();
await p.goto(`${BASE}/students/resume-builder/`);
await p.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
await p.waitForSelector('[data-testid=sample-left]', { timeout: 15000 }).catch(() => {});
check('example resume shows a "not yours" warning', (await p.locator('[data-testid=sample-left]').count()) === 1);
p.once('dialog', (d) => d.accept());
await p.click('[data-testid=clear]');
await p.waitForTimeout(500);
check('warning gone after Start blank', (await p.locator('[data-testid=sample-left]').count()) === 0);

// Community article: Updated date, links to Explore, Topics and Explore show it
const writerEmail = `audit-${RUN}@example.com`;
const w = await b.newContext();
await w.request.post(`${BASE}/api/auth/sign-up/email`, { headers: H, data: { email: writerEmail, password: 'localtest-password-1', name: `Audit Writer ${RUN}` } });
await post('/api/admin/action', { action: 'invite', value: writerEmail });
await w.clearCookies();
await w.request.post(`${BASE}/api/auth/sign-in/email`, { headers: H, data: { email: writerEmail, password: 'localtest-password-1' } });
const para = (t) => ({ type: 'paragraph', content: [{ type: 'text', text: t }] });
const words = Array.from({ length: 70 }, (_, i) => para(`Sentence ${i} about caching layers, edge workers and how a request travels through the network before it reaches the origin server ${RUN}.`));
const saved = await post('/api/posts', { title: `Audit check article ${RUN}`, description: 'A test article used to check the audit fixes for topics, explore and updated dates on TrutiAI.', tags: ['edge-caching'], bodyJson: { type: 'doc', content: words }, category: 'devops' }, w);
check('test article saved', !!saved.id, JSON.stringify(saved).slice(0, 150));
await post('/api/admin/action', { action: 'publish_post', id: saved.id });
await post('/api/admin/action', { action: 'set_settings', values: { community_open: 'true' } });
execSync(`npx wrangler d1 execute tech-blog-db --local --command "update posts set published_at = unixepoch() - 5*86400, updated_at = unixepoch() where id = '${saved.id}'"`, { stdio: 'ignore' });
const art = await html(`/p/${saved.slug}/?r=${RUN}`, admin);
check('article shows an Updated date', art.includes('data-testid="updated"'));
check('article links go to Explore, not Community', art.includes('href="/articles/?tag=edge-caching"') && !art.includes('href="/community/?tag='));
const topics = await html(`/topics/?r=${RUN}`);
check('Topics lists community articles', topics.includes('DevOps') && topics.includes('/articles/?category=devops') && topics.includes('/articles/?tag=edge-caching'));
const explore = await html('/articles/');
check('Explore offers only topics with articles', explore.includes('>DevOps (') && !/<option value="game-development"/.test(explore));
const writerPage = await html(`/writer/${(await (await w.request.get(`${BASE}/api/auth/get-session`)).json()).user.handle}/`);
check('writer page uses the full-size share image', writerPage.includes('og-default.png') && /1 article on TrutiAI/.test(writerPage));

// Editor: weak image descriptions flagged and editable
const ed = await admin.newPage();
await ed.goto(`${BASE}/write/?id=${saved.id}`);
await ed.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
await ed.waitForFunction(() => !!window.__editor);
await ed.evaluate(() => window.__editor.chain().focus('end').setImage({ src: '/og-default.png', alt: 'image 1794839540873' }).run());
await ed.evaluate(() => { const e = window.__editor; let pos = -1; e.state.doc.descendants((n, p) => { if (n.type.name === 'image') pos = p; }); e.commands.setNodeSelection(pos); });
await ed.waitForSelector('[data-testid=edit-alt]');
ed.once('dialog', (d) => d.accept('Diagram of a request passing through the edge cache'));
await ed.click('[data-testid=edit-alt]');
const altNow = await ed.evaluate(() => { let a = ''; window.__editor.state.doc.descendants((n) => { if (n.type.name === 'image') a = n.attrs.alt; }); return a; });
check('"Edit description" changes the image description', altNow === 'Diagram of a request passing through the edge cache', altNow);

// College edit
const college = `audit college ${RUN}`;
await post('/api/admin/ambassadors', { action: 'add_colleges', text: `${college} | noida | UP` });
const cid = Number(new RegExp(String.raw`<tr data-id="(\d+)"[^>]*>\s*<td[^>]*><strong>` + college).exec(await html(`/admin/ambassadors/?q=${encodeURIComponent(RUN)}`, admin))?.[1]);
const e1 = await post('/api/admin/ambassadors', { action: 'edit', id: cid, name: `Audit College ${RUN}`, city: 'Noida', state: 'Uttar Pradesh' });
check('college name, city and state can be corrected', e1.http === 200 && (await html(`/admin/ambassadors/?q=${encodeURIComponent(RUN)}`, admin)).includes('Noida, Uttar Pradesh'));
await post('/api/admin/ambassadors', { action: 'add_colleges', text: `Other Audit ${RUN}` });
const oid = Number(new RegExp(String.raw`<tr data-id="(\d+)"[^>]*>\s*<td[^>]*><strong>Other Audit ` + RUN).exec(await html(`/admin/ambassadors/?q=${encodeURIComponent(RUN)}`, admin))?.[1]);
check('renaming into an existing name is refused', (await post('/api/admin/ambassadors', { action: 'edit', id: oid, name: `audit college ${RUN.toUpperCase()}` })).http === 400 || (await post('/api/admin/ambassadors', { action: 'edit', id: oid, name: `Audit College ${RUN}` })).http === 400);

// clean up
for (const id of [cid, oid]) await post('/api/admin/ambassadors', { action: 'delete', id });
await post('/api/admin/articles', { action: 'delete', id: saved.id, reason: 'Removing the audit test article.' });
await b.close();
const failed = results.filter((x) => !x).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
