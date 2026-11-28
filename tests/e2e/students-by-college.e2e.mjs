/**
 * /admin/students : signed-up students grouped by college (case and spacing ignored), counts, dropdown list,
 * ambassador marker, search, admin only. Run against `npm run preview` with dev login.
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
const college = `Sample Institute ${RUN}`;
const spellings = [college, college.toUpperCase(), `  ${college.toLowerCase()}  `];
for (const [i, c] of spellings.entries()) {
  const s = await signedIn(`sbc${i}-${RUN}@example.com`, `Student ${i} ${RUN}`);
  await s.request.patch(`${BASE}/api/me`, { headers: H, data: { name: `Student ${i} ${RUN}`, college: c } });
}
const other = await signedIn(`sbc-x-${RUN}@example.com`, `Other ${RUN}`);
await other.request.patch(`${BASE}/api/me`, { headers: H, data: { name: `Other ${RUN}`, college: `Elsewhere College ${RUN}` } });

const p = await admin.newPage();
await p.goto(`${BASE}/admin/students/?q=${RUN}`);
const row = p.locator(`li[data-college="${college.toLowerCase()}"]`);
check('college grouped across spellings', (await row.count()) === 1);
check('count is 3', (await row.locator('[data-testid=count]').textContent()).trim() === '3');
check('shows spellings note', (await row.textContent()).includes('3 spellings'));
check('marked as not in your college list', (await row.textContent()).includes('not in your college list'));
await row.locator('summary').click();
check('dropdown lists the students with emails', (await row.locator('tbody tr').count()) === 3 && (await row.textContent()).includes(`sbc0-${RUN}@example.com`));
check('other college listed separately', (await p.locator(`li[data-college="elsewhere college ${RUN}"] [data-testid=count]`).textContent()).trim() === '1');
await p.goto(`${BASE}/admin/students/?q=${encodeURIComponent(`sbc2-${RUN}`)}`);
check('search by student email finds their college', (await p.locator('li[data-college]').count()) === 1);
check('totals shown', /Signed-up accounts/.test(await p.textContent('body')));
check('non-admins refused', (await other.request.get(`${BASE}/admin/students/`, { maxRedirects: 0 })).status() !== 200);

// Ambassador marker when the college is in the list
await admin.request.post(`${BASE}/api/admin/ambassadors`, { headers: H, data: { action: 'add_colleges', text: college } });
const cid = Number(new RegExp(String.raw`<tr data-id="(\d+)"[^>]*>\s*<td[^>]*><strong>` + college).exec(await (await admin.request.get(`${BASE}/admin/ambassadors/?q=${RUN}`)).text())?.[1]);
await admin.request.post(`${BASE}/api/admin/ambassadors`, { headers: H, data: { action: 'assign', id: cid, email: `sbc0-${RUN}@example.com` } });
await p.goto(`${BASE}/admin/students/?q=${RUN}`);
const r2 = p.locator(`li[data-college="${college.toLowerCase()}"]`);
check('in-list college shows "has an ambassador"', (await r2.textContent()).includes('has an ambassador'));
await r2.locator('summary').click();
check('ambassador marked in the list', (await r2.locator('text=Ambassador').count()) >= 1);
await p.screenshot({ path: 'test-results/students-by-college.png' });
await admin.request.post(`${BASE}/api/admin/ambassadors`, { headers: H, data: { action: 'remove', id: cid } });
await admin.request.post(`${BASE}/api/admin/ambassadors`, { headers: H, data: { action: 'delete', id: cid } });

await b.close();
const failed = results.filter((x) => !x).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
