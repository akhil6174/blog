/**
 * Certificates (D-055): admin issues an intern and an ambassador certificate on /admin/certificates; the public
 * page shows "Verified", the name, the QR code and fits a phone; /verify/ sends a typed code to the page; bad and
 * unknown codes are 404; lowercase codes redirect; revoke shows "Not valid"; non-admins are refused; print is one
 * A4 landscape page; delete removes it.  Run against `npm run preview` with dev login:  node tests/e2e/certificates.e2e.mjs
 */
import { chromium } from '@playwright/test';

const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:4321';
const H = { origin: BASE };
const OUT = process.env.SHOTS ?? '';
const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail && !ok ? `  (${detail})` : ''}`); };
const b = await chromium.launch();
const admin = await b.newContext({ viewport: { width: 1280, height: 900 } });
await admin.request.post(`${BASE}/api/auth/sign-in/email`, { headers: H, data: { email: 'akhil6174dwivedi@gmail.com', password: 'localtest-password-1' } });
const api = async (data, ctx = admin) => { const r = await ctx.request.post(`${BASE}/api/admin/certificates`, { headers: H, data }); return { http: r.status(), ...(await r.json().catch(() => ({}))) }; };
const anon = await b.newContext({ viewport: { width: 1280, height: 900 } });

// Admin page issues through the form
const p = await admin.newPage();
await p.goto(`${BASE}/admin/certificates/`);
check('admin page loads', (await p.title()).includes('Certificates'));
await p.fill('input[name=name]', 'Priya Sharma');
await p.fill('input[name=role]', 'AI Intern');
await p.fill('input[name=college]', 'ABC Institute of Technology, Lucknow');
await p.fill('input[name=period]', 'June – August 2026');
await p.fill('input[name=details]', 'Built an AI resume screener with Python and open-source models');
await p.click('button:has-text("Issue certificate")');
await p.waitForSelector('#flash:has-text("issued")');
const intern = (await p.textContent('#flash')).match(/TAI-INT-\d{2}-[A-Z0-9]{6}/)?.[0];
check('intern certificate issued from the form', !!intern, await p.textContent('#flash'));

const amb = await api({ action: 'issue', certificate: { kind: 'ambassador', name: 'Rahul Verma', role: 'Campus Ambassador', college: 'XYZ College of Engineering, Pune', period: 'August – December 2026', issuedOn: '2026-12-13' } });
check('ambassador certificate issued', amb.http === 200 && /^TAI-CA-26-/.test(amb.code), JSON.stringify(amb));
check('missing name refused', (await api({ action: 'issue', certificate: { kind: 'intern', name: '', role: 'Intern', period: 'June 2026', issuedOn: '2026-12-13' } })).http === 400);
check('non-admin refused', (await api({ action: 'issue', certificate: { kind: 'intern', name: 'X Y', role: 'Intern', period: 'June 2026', issuedOn: '2026-12-13' } }, anon)).http >= 401);

// Public page
const v = await anon.newPage();
await v.goto(`${BASE}/certificates/${intern}/`);
const t = await v.textContent('[data-testid=certificate]');
check('certificate shows name, role, college and period', t.includes('Priya Sharma') && t.includes('AI Intern') && t.includes('ABC Institute') && t.includes('June – August 2026'));
check('page says verified', (await v.textContent('[data-testid=cert-status]')).includes('Verified'));
check('QR code drawn', (await v.locator('.qr svg').count()) === 1);
check('noindex', (await v.locator('meta[name=robots][content*=noindex]').count()) > 0);
check('Add to LinkedIn link', (await v.getAttribute('a:has-text("Add to LinkedIn")', 'href')).includes('linkedin.com/profile/add'));
if (OUT) await v.screenshot({ path: `${OUT}/cert-intern.png`, fullPage: true });
await v.emulateMedia({ media: 'print' });
const box = await v.locator('[data-testid=certificate]').boundingBox();
check('print: header hidden, certificate full width', !(await v.locator('body > header').isVisible().catch(() => false)) && Math.abs(box.width - 1122.5) < 3, JSON.stringify(box));
const pdf = await v.pdf({ preferCSSPageSize: true, printBackground: true });
const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
check('PDF is one A4 landscape page', pages === 1, `pages=${pages}`);
if (OUT) (await import('node:fs')).writeFileSync(`${OUT}/cert-intern.pdf`, pdf);
await v.emulateMedia({ media: 'screen' });

const a = await anon.newPage();
await a.goto(`${BASE}/certificates/${amb.code}/`);
check('ambassador wording', (await a.textContent('[data-testid=certificate]')).includes('Certificate of Recognition'));
if (OUT) await a.locator('[data-testid=certificate]').screenshot({ path: `${OUT}/cert-amb.png` });

// Phone
const ph = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
await ph.goto(`${BASE}/certificates/${intern}/`);
check('phone: no sideways scrolling', !(await ph.evaluate(() => document.documentElement.scrollWidth > innerWidth)));
if (OUT) await ph.screenshot({ path: `${OUT}/cert-phone.png`, fullPage: true });

// Verify page, bad codes, lowercase redirect
await v.goto(`${BASE}/verify/`);
await v.fill('#code', 'tai-int-00-zzzz');
await v.click('button:has-text("Check certificate")');
check('verify page rejects a malformed ID', (await v.textContent('#err')).length > 0);
await v.fill('#code', ` ${intern.toLowerCase()} `);
await Promise.all([v.waitForURL(`**/certificates/${intern}/`), v.click('button:has-text("Check certificate")')]);
check('verify page opens the certificate', v.url().endsWith(`/certificates/${intern}/`));
check('unknown code is 404', (await anon.request.get(`${BASE}/certificates/TAI-INT-26-ZZZZZZ/`)).status() === 404);
check('junk code is 404', (await anon.request.get(`${BASE}/certificates/hello/`)).status() === 404);
const low = await anon.request.get(`${BASE}/certificates/${intern.toLowerCase()}/`, { maxRedirects: 0 });
check('lowercase code redirects', low.status() === 301 && low.headers().location?.includes(intern));

// Revoke, valid again, delete
check('revoke', (await api({ action: 'revoke', code: intern, revoked: true })).http === 200);
await v.goto(`${BASE}/certificates/${intern}/`);
check('revoked page says not valid', (await v.textContent('[data-testid=cert-status]')).includes('Not valid') && (await v.locator('.revoked-stamp').count()) === 1);
if (OUT) await v.locator('[data-testid=certificate]').screenshot({ path: `${OUT}/cert-revoked.png` });
check('make valid again', (await api({ action: 'revoke', code: intern, revoked: false })).http === 200);
await p.goto(`${BASE}/admin/certificates/`);
check('admin list shows both', (await p.textContent('[data-testid=cert-list]')).includes(intern) && (await p.textContent('[data-testid=cert-list]')).includes(amb.code));
check('delete', (await api({ action: 'delete', code: amb.code })).http === 200 && (await anon.request.get(`${BASE}/certificates/${amb.code}/`)).status() === 404);

await b.close();
console.log(`\n${results.filter(Boolean).length}/${results.length} passed`);
process.exit(results.every(Boolean) ? 0 : 1);
