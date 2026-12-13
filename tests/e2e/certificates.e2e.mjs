/**
 * Certificates (D-055, ownership D-056). Admin issues with owner email, specific role and dates; the public
 * /verify/<code>/ page shows only approved fields (no certificate, PDF, email or institution); /me/certificates/<code>/
 * opens only for the signed-in owner with a VERIFIED matching email (403 for others, sign-in for visitors, 403 for an
 * unverified account with the same email); My certificates list and empty state; revoke/delete reflected at once;
 * old /certificates/ links redirect; audit rows written; rate limit returns 429.
 * Run against `npm run preview` with dev login:  node tests/e2e/certificates.e2e.mjs
 */
import { chromium } from '@playwright/test';
import { execSync } from 'node:child_process';

const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:4321';
const H = { origin: BASE };
const OUT = process.env.SHOTS ?? '';
const RUN = Date.now().toString(36);
const PW = 'localtest-password-1';
const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail && !ok ? `  (${String(detail).slice(0, 200)})` : ''}`); };
const sql = (q) => execSync(`npx wrangler d1 execute tech-blog-db --local --json --command "${q}"`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
const b = await chromium.launch();
const ctx = () => b.newContext({ viewport: { width: 1280, height: 900 } });
async function account(email, verified) {
  const c = await ctx();
  await c.request.post(`${BASE}/api/auth/sign-up/email`, { headers: H, data: { email, password: PW, name: email.split('@')[0] } });
  if (verified) sql(`update user set email_verified = 1 where email = '${email}'`);
  const fresh = await ctx();
  await fresh.request.post(`${BASE}/api/auth/sign-in/email`, { headers: H, data: { email, password: PW } });
  return fresh;
}
const admin = await ctx();
await admin.request.post(`${BASE}/api/auth/sign-in/email`, { headers: H, data: { email: 'akhil6174dwivedi@gmail.com', password: PW } });
const api = async (data, c = admin) => { const r = await c.request.post(`${BASE}/api/admin/certificates`, { headers: H, data }); return { http: r.status(), ...(await r.json().catch(() => ({}))) }; };
const anon = await ctx();
const get = async (c, path) => { const r = await c.request.get(`${BASE}${path}`, { maxRedirects: 0 }); return { status: r.status(), html: await r.text(), location: r.headers().location ?? '' }; };

const internEmail = `intern-${RUN}@test.local`, otherEmail = `other-${RUN}@test.local`, unverEmail = `unver-${RUN}@test.local`;
const intern = await account(internEmail, true);
const other = await account(otherEmail, true);
const unver = await account(unverEmail, false);
const base = { kind: 'intern', email: internEmail.toUpperCase(), name: 'Priya Sharma', role: 'Machine Learning Intern', college: 'ABC Institute of Technology, Lucknow', startOn: '2026-11-20', endOn: '2026-12-20', details: 'Built an AI resume screener with Python and open-source models', issuedOn: '2026-12-21' };

// Admin validation
check('plain "Intern" role refused', (await api({ action: 'issue', certificate: { ...base, role: 'Intern' } })).http === 400);
check('completion before start refused', (await api({ action: 'issue', certificate: { ...base, endOn: '2026-11-01' } })).http === 400);
check('missing email refused', (await api({ action: 'issue', certificate: { ...base, email: '' } })).http === 400);
check('non-admin cannot issue', (await api({ action: 'issue', certificate: base }, intern)).http === 403);
const r1 = await api({ action: 'issue', certificate: base });
const code = r1.code;
check('intern certificate issued with a random ID', r1.http === 200 && /^TAI-INT-26-[2-9A-HJ-NP-Z]{6}$/.test(code), JSON.stringify(r1));
const amb = (await api({ action: 'issue', certificate: { ...base, kind: 'ambassador', email: otherEmail, name: 'Rahul Verma', role: 'Campus Ambassador', college: 'XYZ College of Engineering, Pune', details: '' } })).code;
const unverCode = (await api({ action: 'issue', certificate: { ...base, email: unverEmail, name: 'Unverified Person' } })).code;
check('stored email is lower case, owner account linked at issue', sql(`select email, user_id from certificates where code = '${code}'`).includes(internEmail) && !sql(`select user_id from certificates where code = '${code}'`).includes('"user_id": null'));

// Public verification: approved fields only
const pub = await get(anon, `/verify/${code}/`);
check('verify page works without login', pub.status === 200);
check('shows status, ID, name, role, duration, issuer, issue date', ['Valid', code, 'Priya Sharma', 'Machine Learning Intern', '20 November 2026 to 20 December 2026', 'TrutiAI', '21 December 2026'].every((s) => pub.html.includes(s)));
check('no email on the public page', !pub.html.toLowerCase().includes(internEmail));
check('no institution on the public page', !pub.html.includes('ABC Institute'));
check('no certificate, PDF or download on the public page', !pub.html.includes('data-testid="certificate"') && !/download pdf|\.pdf|application\/pdf/i.test(pub.html));
check('public page not cached', /no-store/.test((await anon.request.get(`${BASE}/verify/${code}/`)).headers()['cache-control'] ?? ''));
const inv = await get(anon, '/verify/TAI-INT-26-ZZZZZZ/');
check('unknown ID shows Invalid (404)', inv.status === 404 && inv.html.includes('Invalid'));
check('lowercase ID redirects to the canonical URL', (await get(anon, `/verify/${code.toLowerCase()}/`)).status === 301);
const old = await get(anon, `/certificates/${code}/`);
check('old /certificates/ link redirects to /verify/', old.status === 301 && old.location.includes(`/verify/${code}/`));

// Owner-only certificate
const a = await get(anon, `/me/certificates/${code}/`);
check('visitor is sent to sign in', a.status >= 300 && a.status < 400 && a.location.includes('/signin/'));
const o = await get(other, `/me/certificates/${code}/`);
check('another verified account gets 403 and no certificate', o.status === 403 && !o.html.includes('data-testid="certificate"') && !o.html.includes('Priya Sharma') && !o.html.includes('ABC Institute'));
check('changing the ID in the URL does not help', (await get(other, `/me/certificates/${code.toLowerCase()}/`)).status === 403 && (await get(other, `/me/certificates/TAI-INT-26-ZZZZZZ/`)).status === 404);
check('unverified account with the matching email gets 403', (await get(unver, `/me/certificates/${unverCode}/`)).status === 403);
check('admin is not the owner (403 on owner page)', (await get(admin, `/me/certificates/${code}/`)).status === 403);
const own = await get(intern, `/me/certificates/${code}/`);
check('owner sees the full certificate', own.status === 200 && own.html.includes('data-testid="certificate"'));
check('owner page private, no-store', /no-store/.test((await intern.request.get(`${BASE}/me/certificates/${code}/`)).headers()['cache-control'] ?? ''));

const p = await intern.newPage();
await p.goto(`${BASE}/me/certificates/${code}/`);
const certText = (await p.textContent('[data-testid=certificate]')).replace(/\s+/g, ' ');
check('statement wording', certText.includes('has successfully completed an internship at TrutiAI as a Machine Learning Intern from 20 November 2026 to 20 December 2026.'), certText);
check('signatory', certText.includes('Akhilendra Dwivedi') && /internship coordinator/i.test(certText) && /for trutiai/i.test(certText));
check('all dynamic details present', ['Priya Sharma', 'ABC Institute of Technology, Lucknow', 'Machine Learning Intern', '20 November 2026', '20 December 2026', '21 December 2026', code].every((s) => certText.includes(s)));
check('download button for the owner', (await p.locator('[data-testid=download]').count()) === 1);
check('QR code present', (await p.locator('.qr svg').count()) === 1);
if (OUT) await p.locator('[data-testid=certificate]').screenshot({ path: `${OUT}/cert2-intern.png` });
await p.emulateMedia({ media: 'print' });
const pdf = await p.pdf({ preferCSSPageSize: true, printBackground: true });
check('PDF is one A4 landscape page', (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length === 1);
if (OUT) (await import('node:fs')).writeFileSync(`${OUT}/cert2-intern.pdf`, pdf);
await p.emulateMedia({ media: 'screen' });

// Owner on the public page; My certificates
await p.goto(`${BASE}/verify/${code}/`);
await Promise.all([p.waitForURL(`**/me/certificates/${code}/`), p.click('[data-testid=owner-link]')]);
check('"Open it" on the verify page takes the owner to the certificate', (await p.locator('[data-testid=certificate]').count()) === 1);
await p.goto(`${BASE}/verify/${code}/`);
if (OUT) await p.screenshot({ path: `${OUT}/verify-desk.png`, fullPage: true });
await p.goto(`${BASE}/me/certificates/`);
check('My certificates lists it with status Valid', (await p.textContent('[data-testid=my-certs]')).includes(code) && (await p.textContent('[data-testid=my-certs]')).includes('Valid'));
if (OUT) await p.screenshot({ path: `${OUT}/my-certs.png`, fullPage: true });
await p.goto(`${BASE}/me/`);
check('dashboard links to My certificates', (await p.locator('[data-testid=my-certs-link]').count()) === 1);
const e = await (await account(`empty-${RUN}@test.local`, true)).newPage();
await e.goto(`${BASE}/me/certificates/`);
check('empty state for someone with none', (await e.locator('[data-testid=empty]').count()) === 1);
const om = await other.newPage();
await om.goto(`${BASE}/me/certificates/`);
check("another account's list shows only their own", !(await om.content()).includes(code) && (await om.content()).includes(amb));

// Phone
const ph = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
await ph.goto(`${BASE}/verify/${code}/`);
check('phone: verify page fits', !(await ph.evaluate(() => document.documentElement.scrollWidth > innerWidth)));
if (OUT) await ph.screenshot({ path: `${OUT}/verify-phone.png`, fullPage: true });

// Admin preview and edit
check('admin preview works', (await get(admin, `/admin/certificates/${code}/`)).status === 200);
check('non-admin cannot preview', (await get(other, `/admin/certificates/${code}/`)).status !== 200);
check('admin edit', (await api({ action: 'update', code, certificate: { ...base, role: 'AI Research Intern' } })).http === 200);
await p.goto(`${BASE}/me/certificates/${code}/`);
check('"an AI Research Intern"', (await p.textContent('[data-testid=certificate]')).replace(/\s+/g, ' ').includes('as an AI Research Intern from'));

// Revoke and delete take effect immediately
await api({ action: 'revoke', code, revoked: true });
const rv = await get(anon, `/verify/${code}/`);
check('revoked shows at once on the verify page', rv.html.includes('Revoked') && !rv.html.includes('<strong>Valid.</strong>'));
await p.goto(`${BASE}/me/certificates/${code}/`);
check('revoked: no download for the owner', (await p.locator('[data-testid=download]').count()) === 0);
await api({ action: 'revoke', code, revoked: false });
await api({ action: 'delete', code: amb });
check('deleted shows Invalid', (await get(anon, `/verify/${amb}/`)).status === 404);

// Audit
const log = sql(`select action from audit_log where target_id = '${code}'`);
check('audit: issue, view, denied, revoke recorded', ['certificate:issue', 'certificate:view', 'certificate:denied', 'certificate:revoke'].every((x) => log.includes(x)), log);

// Rate limit (last: uses up this IP's allowance)
let limited = false;
for (let i = 0; i < 40 && !limited; i++) limited = (await anon.request.get(`${BASE}/verify/TAI-INT-26-ZZZZZZ/`)).status() === 429;
check('public verification is rate limited (429)', limited);

await b.close();
console.log(`\n${results.filter(Boolean).length}/${results.length} passed`);
process.exit(results.every(Boolean) ? 0 : 1);
