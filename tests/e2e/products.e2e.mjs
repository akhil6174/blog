/**
 * Products and services (D-053): page off by default (404, no header link); admin adds a product with icon, cover,
 * screenshots, links, a hosted zip download and a Markdown page; adds a service; publishes; turns the page on; the
 * header/footer link appears; the download works with the right name; hidden items are admin-preview only; file
 * types and non-admins are refused; delete removes the file. Also: no founder name on About/footer, new hero.
 * Run against `npm run preview` with dev login:  node tests/e2e/products.e2e.mjs
 */
import { chromium } from '@playwright/test';

const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:4321';
const H = { origin: BASE };
const RUN = Date.now().toString(36);
const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail && !ok ? `  (${detail})` : ''}`); };
const b = await chromium.launch();
const admin = await b.newContext({ viewport: { width: 1280, height: 900 } });
await admin.request.post(`${BASE}/api/auth/sign-in/email`, { headers: H, data: { email: 'akhil6174dwivedi@gmail.com', password: 'localtest-password-1' } });
const api = async (data, ctx = admin) => { const r = await ctx.request.post(`${BASE}/api/admin/products`, { headers: H, data }); return { http: r.status(), ...(await r.json().catch(() => ({}))) }; };
const anon = await b.newContext({ viewport: { width: 1280, height: 900 } });
const get = async (path, ctx = anon) => { const r = await ctx.request.get(`${BASE}${path}`); return { status: r.status(), html: await r.text() }; };

// Positioning and no founder name
const about = (await get('/about/')).html;
check('About has no founder name', !about.includes('Akhilendra') && !about.includes('Akhil D'));
check('About presents AI services and solutions', about.includes('AI services and technology solutions') && about.includes('Products and free tools'));
const home = (await get('/')).html;
check('hero leads with products and services for industries', home.includes('We build AI products and') && home.includes('Work with us') && home.includes('Healthcare'));
check('footer has no founder name', !/Owned and operated by|Akhilendra Dwivedi/.test(home.split('site-footer')[1] ?? ''));

// Off by default
await api({ action: 'settings', open: false });
check('Products page off: 404', (await get('/products/')).status === 404);
check('/api/site says off', (await (await anon.request.get(`${BASE}/api/site`)).json()).products === false);

// Add a product through the editor UI
const p = await admin.newPage();
await p.goto(`${BASE}/admin/products/new/?kind=product`);
const name = `Tab Saver ${RUN}`;
await p.fill('[name=name]', name);
await p.fill('[name=tagline]', 'Save and restore your browser tabs in one click');
await p.fill('[name=summary]', 'A small Chrome extension that remembers your tabs.');
await p.fill('[name=badge]', 'Free');
await p.fill('[name=ctaLabel]', 'Add to Chrome');
await p.fill('[name=ctaUrl]', 'https://chromewebstore.google.com/detail/example');
await p.fill('[name=body]', '## What it does\n- Saves **all** open tabs\n- Restores them later\n\n## Install\n1. Download the zip\n2. Load unpacked');
const img = async (w, h, color) => Buffer.from(await p.evaluate(([w, h, c]) => { const k = document.createElement('canvas'); k.width = w; k.height = h; const g = k.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, w, h); return k.toDataURL('image/png').split(',')[1]; }, [w, h, color]), 'base64');
await p.setInputFiles('[data-image=icon]', { name: 'i.png', mimeType: 'image/png', buffer: await img(300, 300, '#6a5cb1') });
await p.waitForFunction(() => /^\/media\//.test(document.querySelector('[name=icon]').value));
await p.setInputFiles('[data-image=cover]', { name: 'c.png', mimeType: 'image/png', buffer: await img(1600, 900, '#1d4ed8') });
await p.waitForFunction(() => /^\/media\//.test(document.querySelector('[name=cover]').value));
await p.setInputFiles('[data-image=gallery]', [{ name: 'g1.png', mimeType: 'image/png', buffer: await img(800, 500, '#0f766e') }, { name: 'g2.png', mimeType: 'image/png', buffer: await img(800, 500, '#b45309') }]);
await p.waitForFunction(() => document.querySelectorAll('#gallery img').length === 2, null, { timeout: 15000 });
await p.click('#add-link');
await p.fill('[data-l="0"][data-k=label]', 'GitHub');
await p.fill('[data-l="0"][data-k=url]', 'https://github.com/example/tab-saver');
const zip = Buffer.from('PK\x05\x06' + '\0'.repeat(18), 'binary');
await p.setInputFiles('#file-input', { name: 'tab saver v1.zip', mimeType: 'application/zip', buffer: zip });
await p.waitForFunction(() => /Uploaded/.test(document.getElementById('file-msg').textContent));
await p.check('[name=published]');
await Promise.all([p.waitForURL(/\/admin\/products\/\d+\/$/), p.click('button:has-text("Save")')]);
check('product saved', /\/admin\/products\/\d+\/$/.test(p.url()));
const slug = `tab-saver-${RUN}`;

// Service via API
const svc = await api({ action: 'save', offering: { kind: 'service', name: `AI Chatbot Setup ${RUN}`, tagline: 'An assistant trained on your organisation\'s documents', summary: 'We set up and maintain it.', price: 'From ₹15,000', ctaLabel: 'Get in touch', ctaUrl: '/contact/', published: true } });
check('service saved', svc.http === 200, JSON.stringify(svc));
check('page still 404 while off', (await get(`/products/${slug}/`)).status === 404);
check('admin can preview while off', (await get(`/products/${slug}/`, admin)).html.includes('Preview:'));

// Turn on
await p.goto(`${BASE}/admin/products/`);
await Promise.all([p.waitForEvent('load'), p.click('#toggle')]);
check('admin shows ON', (await p.textContent('[data-testid=state]')).trim() === 'ON');
const list = await get('/products/');
check('Products page lists the product and the service', list.status === 200 && list.html.includes(name) && list.html.includes(`AI Chatbot Setup ${RUN}`) && list.html.includes('From ₹15,000'));
const page = await get(`/products/${slug}/`);
check('product page: Markdown body', page.html.includes('<h2>What it does</h2>') && page.html.includes('<strong>all</strong>') && page.html.includes('<ol><li>Download the zip</li>'));
check('product page: images', /<img src="\/media\/[a-z0-9]+\.webp" alt=""/.test(page.html) && (page.html.match(/screenshot \d/g) ?? []).length === 2);
check('product page: button and links', page.html.includes('Add to Chrome') && page.html.includes('href="https://github.com/example/tab-saver"'));
check('product page: structured data', page.html.includes('"@type":"SoftwareApplication"'));
const dl = /href="(\/files\/[a-f0-9]{24}\/tab-saver-v1\.zip)"/.exec(page.html)?.[1];
check('download link present', !!dl, page.html.slice(0, 200));
const fr = await anon.request.get(`${BASE}${dl}`);
check('download works with the right name and type', fr.status() === 200 && fr.headers()['content-disposition']?.includes('tab-saver-v1.zip') && fr.headers()['content-type'] === 'application/zip' && (await fr.body()).length === zip.length);
check('wrong file name 404', (await anon.request.get(`${BASE}${dl.replace('tab-saver-v1.zip', 'x.zip')}`)).status() === 404);

// Header/footer link appears
const v = await anon.newPage();
await v.goto(`${BASE}/`);
await v.waitForFunction(() => !document.querySelector('header [data-products-link]').hasAttribute('hidden'), null, { timeout: 8000 }).catch(() => {});
check('header shows Products link when on', !(await v.locator('header [data-products-link]').first().evaluate((a) => a.hidden)));
check('footer shows Products link when on', !(await v.locator('footer [data-products-link]').evaluate((a) => a.hidden)));
await v.screenshot({ path: 'test-results/home-hero.png' });
await v.goto(`${BASE}/products/`);
await v.screenshot({ path: 'test-results/products.png', fullPage: true });
await v.goto(`${BASE}/products/${slug}/`);
await v.screenshot({ path: 'test-results/product-page.png', fullPage: true });

// Refusals
check('exe files refused', (await admin.request.post(`${BASE}/api/admin/product-file?name=setup.exe`, { headers: { ...H, 'content-type': 'application/octet-stream' }, data: zip })).status() === 400);
check('non-admins cannot upload files', (await anon.request.post(`${BASE}/api/admin/product-file?name=a.zip`, { headers: { ...H, 'content-type': 'application/octet-stream' }, data: zip })).status() !== 200);
check('non-admins cannot edit', (await api({ action: 'settings', open: false }, anon)).http !== 200);
check('duplicate address refused', (await api({ action: 'save', offering: { kind: 'product', name: 'Other', slug, published: false } })).http === 400);
check('unsafe link refused', (await api({ action: 'save', offering: { kind: 'product', name: 'Bad', links: [{ label: 'x', url: 'javascript:alert(1)' }] } })).http === 400);

// Hide, then delete (file removed)
const id = Number(/\/admin\/products\/(\d+)\//.exec(p.url())?.[1] ?? (await get('/admin/products/', admin)).html.match(new RegExp(String.raw`data-row="(\d+)"[\s\S]{0,400}?` + name))?.[1]);
const rows = (await get('/admin/products/', admin)).html;
const pid = Number(new RegExp(String.raw`data-row="(\d+)"[\s\S]{0,500}?` + name).exec(rows)?.[1]) || id;
await api({ action: 'publish', id: pid, published: false });
check('hidden product 404 for visitors', (await get(`/products/${slug}/`)).status === 404);
await api({ action: 'delete', id: pid });
check('deleted product page gone', (await get(`/products/${slug}/`, admin)).status === 404);
check('its download deleted', (await anon.request.get(`${BASE}${dl}`)).status() === 404);
const sid = Number(new RegExp(String.raw`data-row="(\d+)"[\s\S]{0,500}?AI Chatbot Setup ${RUN}`).exec((await get('/admin/products/', admin)).html)?.[1]);
if (sid) await api({ action: 'delete', id: sid });
await api({ action: 'settings', open: false });
check('turned off again: 404', (await get('/products/')).status === 404);

await b.close();
const failed = results.filter((x) => !x).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
