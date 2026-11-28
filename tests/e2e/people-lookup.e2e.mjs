/**
 * /admin/people "Fill from account": typing a TrutiAI email fills name, photo, college, GitHub, LinkedIn, website and
 * bio from that account, picks intern/ambassador, and the profile saves. Unknown emails and non-admins are refused.
 * Run against `npm run preview` with dev login:  node tests/e2e/people-lookup.e2e.mjs
 */
import { chromium } from '@playwright/test';

const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:4321';
const H = { origin: BASE };
const RUN = Date.now().toString(36);
const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail && !ok ? `  (${detail})` : ''}`); };
const b = await chromium.launch();
async function signedIn(email, name) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.request.post(`${BASE}/api/auth/sign-up/email`, { headers: H, data: { email, password: 'localtest-password-1', name } });
  await ctx.request.post(`${BASE}/api/auth/sign-in/email`, { headers: H, data: { email, password: 'localtest-password-1' } });
  return ctx;
}
const admin = await signedIn('akhil6174dwivedi@gmail.com', 'Admin');

// A student with a filled-in profile and an uploaded photo.
const email = `lookup-${RUN}@example.com`;
const student = await signedIn(email, `Meera Iyer ${RUN}`);
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');
const up = await (await student.request.post(`${BASE}/api/media?kind=avatar`, { headers: { ...H, 'content-type': 'image/png' }, data: png })).json();
await student.request.patch(`${BASE}/api/me`, { headers: H, data: { name: `Meera Iyer ${RUN}`, bio: 'Final-year CSE student who loves backend systems.', college: 'VIT Vellore', github: 'meera-dev', linkedin: 'linkedin.com/in/meera-iyer', website: 'https://meera.dev', image: up.url } });
await admin.request.post(`${BASE}/api/admin/internships`, { headers: H, data: { action: 'create', name: `Meera Iyer ${RUN}`, email, note: '' } });

const p = await admin.newPage();
await p.goto(`${BASE}/admin/people/`);
await p.locator('details:has(summary:has-text("Add a profile"))').evaluate((d) => { d.open = true; });
const f = p.locator('details:has(summary:has-text("Add a profile")) form');
await f.locator('.lookup-email').fill(email.toUpperCase());
await f.locator('button.lookup').click();
await p.waitForFunction(() => /Filled|No TrutiAI|valid/.test(document.querySelector('.lookup-msg')?.textContent ?? ''));
check('name filled', (await f.locator('[name=name]').inputValue()) === `Meera Iyer ${RUN}`);
check('college filled', (await f.locator('[name=college]').inputValue()) === 'VIT Vellore');
check('GitHub and LinkedIn filled', (await f.locator('[name=github]').inputValue()) === 'https://github.com/meera-dev' && (await f.locator('[name=linkedin]').inputValue()) === 'https://www.linkedin.com/in/meera-iyer');
check('website and bio filled', (await f.locator('[name=website]').inputValue()) === 'https://meera.dev' && (await f.locator('[name=summary]').inputValue()).includes('backend systems'));
check('photo filled', (await f.locator('[name=photo]').inputValue()) === up.url);
check('recognised as intern with a role', (await f.locator('[name=kind]').inputValue()) === 'intern' && (await f.locator('[name=role]').inputValue()) === 'Technical Content Intern');
check('message says what was filled', /Filled: .*photo/.test(await f.locator('.lookup-msg').textContent()));
await f.locator('[name=period]').fill('Oct – Dec 2026');
await Promise.all([p.waitForEvent('load'), f.locator('button:has-text("Add profile")').click()]);
check('profile saved', (await p.textContent('body')).includes(`Meera Iyer ${RUN}`));

// Someone with no ambassador/intern status: the typed role is used.
const plainEmail = `lookup-plain-${RUN}@example.com`;
await signedIn(plainEmail, `Ravi Plain ${RUN}`);
await p.goto(`${BASE}/admin/people/`);
await p.locator('details:has(summary:has-text("Add a profile"))').evaluate((d) => { d.open = true; });
const g = p.locator('details:has(summary:has-text("Add a profile")) form');
await g.locator('.lookup-email').fill(plainEmail);
await g.locator('button.lookup').click();
await p.waitForFunction(() => /Filled/.test(document.querySelector('details[open] .lookup-msg')?.textContent ?? ''));
check('no status: role left empty', (await g.locator('[name=role]').inputValue()) === '' && (await g.locator('[name=name]').inputValue()) === `Ravi Plain ${RUN}`);
await g.locator('.lookup-role').fill('AI Intern');
await g.locator('button.lookup').click();
await p.waitForFunction(() => /role/.test(document.querySelector('details[open] .lookup-msg')?.textContent ?? ''));
check('typed role is used', (await g.locator('[name=role]').inputValue()) === 'AI Intern');
await Promise.all([p.waitForEvent('load'), g.locator('button:has-text("Add profile")').click()]);
check('saved with the typed role', /Ravi Plain[\s\S]{0,200}AI Intern/.test(await p.textContent('body')));

const nobody = await admin.request.get(`${BASE}/api/admin/people?email=nobody-${RUN}@example.com`);
check('unknown email explained', nobody.status() === 404 && (await nobody.json()).error.includes('sign in once'));
check('non-admins cannot look people up', (await student.request.get(`${BASE}/api/admin/people?email=${encodeURIComponent(email)}`)).status() === 403);
check('Google profile photos accepted', (await admin.request.post(`${BASE}/api/admin/people`, { headers: H, data: { action: 'save', person: { kind: 'ambassador', name: `Google Photo ${RUN}`, photo: 'https://lh3.googleusercontent.com/a/ACg8ocJexample=s96-c' } } })).status() === 200);
check('other photo addresses refused', (await admin.request.post(`${BASE}/api/admin/people`, { headers: H, data: { action: 'save', person: { kind: 'ambassador', name: 'Bad Photo', photo: 'https://evil.example/x.png' } } })).status() === 400);
await p.screenshot({ path: 'test-results/people-lookup.png' });

// clean up
const html = await (await admin.request.get(`${BASE}/admin/people/`)).text();
for (const name of [`Meera Iyer ${RUN}`, `Google Photo ${RUN}`, `Ravi Plain ${RUN}`]) {
  const id = Number(new RegExp(String.raw`data-row="(\d+)"[\s\S]{0,600}?` + name).exec(html)?.[1]);
  if (id) await admin.request.post(`${BASE}/api/admin/people`, { headers: H, data: { action: 'delete', id } });
}
await b.close();
const failed = results.filter((x) => !x).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
