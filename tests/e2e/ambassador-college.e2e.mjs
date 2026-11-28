/**
 * An ambassador's profile college follows their role (D-052): assigning sets it, removing clears it (and unlocks the
 * field), moving to another college updates it; Students by college follows; old mismatches are repaired when the
 * ambassador opens /me and by the hourly job. Run against `npm run preview` with dev login.
 */
import { chromium } from '@playwright/test';
import { execSync } from 'node:child_process';

const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:4321';
const H = { origin: BASE };
const RUN = Date.now().toString(36);
const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail && !ok ? `  (${detail})` : ''}`); };
const b = await chromium.launch();
async function signedIn(email, name) {
  const ctx = await b.newContext();
  await ctx.request.post(`${BASE}/api/auth/sign-up/email`, { headers: H, data: { email, password: 'localtest-password-1', name } });
  await ctx.request.post(`${BASE}/api/auth/sign-in/email`, { headers: H, data: { email, password: 'localtest-password-1' } });
  return ctx;
}
const admin = await signedIn('akhil6174dwivedi@gmail.com', 'Admin');
const amb = async (data) => (await admin.request.post(`${BASE}/api/admin/ambassadors`, { headers: H, data })).json();
const html = async (ctx, path) => (await ctx.request.get(`${BASE}${path}`)).text();
const collegeField = async (ctx) => { const h = await html(ctx, '/me/'); return { value: /data-testid="college"[^>]*value="([^"]*)"|value="([^"]*)"[^>]*data-testid="college"/.exec(h)?.slice(1).find(Boolean) ?? '', locked: /<input[^>]*name="college"[^>]*readonly/.test(h) }; };

const A = `Alpha Tech ${RUN}`, B = `Beta Tech ${RUN}`;
await amb({ action: 'add_colleges', text: `${A}\n${B}` });
const page = await html(admin, `/admin/ambassadors/?q=${RUN}`);
const idOf = (n) => Number(new RegExp(String.raw`<tr data-id="(\d+)"[^>]*>\s*<td[^>]*><strong>` + n).exec(page)?.[1]);
const [ida, idb] = [idOf(A), idOf(B)];
const email = `ambcol-${RUN}@example.com`;
const s = await signedIn(email, `Ravi ${RUN}`);
await s.request.patch(`${BASE}/api/me`, { headers: H, data: { name: `Ravi ${RUN}`, college: `Old University ${RUN}` } });

await amb({ action: 'assign', id: ida, email });
let f = await collegeField(s);
check('assigning replaces an existing college', f.value === A && f.locked, JSON.stringify(f));
await amb({ action: 'remove', id: ida });
f = await collegeField(s);
check('removing clears that college and unlocks the field', f.value === '' && !f.locked, JSON.stringify(f));
await amb({ action: 'assign', id: idb, email });
f = await collegeField(s);
check('new ambassador college shown', f.value === B && f.locked, JSON.stringify(f));
const sbc = await html(admin, `/admin/students/?q=${RUN}`);
check('Students by college counts them under the new college only', sbc.includes(`data-college="${B.toLowerCase()}"`) && !sbc.includes(`data-college="${A.toLowerCase()}"`));
check('saving the profile keeps the ambassador college', (await s.request.patch(`${BASE}/api/me`, { headers: H, data: { name: `Ravi ${RUN}`, college: A } })).ok() && (await collegeField(s)).value === B);

// Old data: profile college out of step with the role
const uid = (await (await s.request.get(`${BASE}/api/auth/get-session`)).json()).user.id;
execSync(`npx wrangler d1 execute tech-blog-db --local --command "update user set college = 'Stale ${RUN}' where id = '${uid}'"`, { stdio: 'ignore' });
f = await collegeField(s);
check('opening the dashboard repairs a stale college', f.value === B, JSON.stringify(f));
execSync(`npx wrangler d1 execute tech-blog-db --local --command "update user set college = 'Stale ${RUN}' where id = '${uid}'"`, { stdio: 'ignore' });
await admin.request.post(`${BASE}/api/admin/action`, { headers: H, data: { action: 'run_cron' } });
check('the hourly job repairs it too', !(await html(admin, `/admin/students/?q=Stale%20${RUN}`)).includes(`data-college="stale ${RUN}"`));

// A removed ambassador who really studies elsewhere keeps their own college
await amb({ action: 'remove', id: idb });
await s.request.patch(`${BASE}/api/me`, { headers: H, data: { name: `Ravi ${RUN}`, college: `My Real College ${RUN}` } });
f = await collegeField(s);
check('after removal they can set their own college', f.value === `My Real College ${RUN}` && !f.locked, JSON.stringify(f));

for (const id of [ida, idb]) await amb({ action: 'delete', id });
await b.close();
const failed = results.filter((x) => !x).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
