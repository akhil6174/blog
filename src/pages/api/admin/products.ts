/**
 * POST /api/admin/products (admin only, via middleware; audited) (D-053):
 *  save { offering }   add or edit a product or service (and its page)
 *  publish { id, published }
 *  delete { id }       also deletes its uploaded files
 *  settings { open }   turn the public /products/ page on or off
 *  stats { stats }     the counters shown under the services ([{ label, value }], up to 6)
 */
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { and, eq, ne } from 'drizzle-orm';
import { z } from 'zod';
import { audit } from '../../../lib/audit';
import { db, offerings } from '../../../lib/db';
import { setSetting } from '../../../lib/db/settings';
import { MEDIA_PATH } from '../../../lib/media';
import { getById, refreshProducts, SITE_IMAGE } from '../../../lib/offerings';
import { toSlug } from '../../../lib/simple-md';

export const prerender = false;
const json = (b: unknown, status = 200) => Response.json(b, { status, headers: { 'cache-control': 'no-store' } });
const opt = (max: number) => z.string().trim().max(max).optional().transform((v) => v || null);
const url = z.string().trim().max(500).refine((v) => /^(https:\/\/|\/|mailto:)[^\s]*$/.test(v), 'Links must start with https://, / or mailto:');
const image = z.string().trim().max(200).refine((v) => MEDIA_PATH.test(v) || SITE_IMAGE.test(v), 'Upload images with the upload buttons.');
const FileItem = z.object({ label: z.string().trim().max(60), key: z.string().regex(/^[a-f0-9]{24}$/), name: z.string().max(90), size: z.number().int().min(0), type: z.string().max(80) });

const Offering = z.object({
  id: z.number().int().positive().optional(),
  kind: z.enum(['product', 'service']),
  name: z.string().trim().min(2, 'Name needs at least 2 characters.').max(80),
  slug: z.string().trim().max(60).optional().default(''),
  tagline: opt(140),
  summary: opt(300),
  body: opt(20000),
  icon: image.optional().or(z.literal('')).transform((v) => v || null),
  cover: image.optional().or(z.literal('')).transform((v) => v || null),
  gallery: z.array(image).max(12).default([]),
  links: z.array(z.object({ label: z.string().trim().min(1).max(40), url })).max(8).default([]),
  files: z.array(FileItem).max(5).default([]),
  badge: opt(30),
  price: opt(60),
  ctaLabel: opt(40),
  ctaUrl: url.optional().or(z.literal('')).transform((v) => v || null),
  published: z.boolean().default(false),
  sort: z.number().int().min(0).max(9999).default(100),
});

const Body = z.discriminatedUnion('action', [
  z.object({ action: z.literal('save'), offering: Offering }),
  z.object({ action: z.literal('publish'), id: z.number().int(), published: z.boolean() }),
  z.object({ action: z.literal('delete'), id: z.number().int() }),
  z.object({ action: z.literal('settings'), open: z.boolean() }),
  z.object({ action: z.literal('stats'), stats: z.array(z.object({ label: z.string().trim().min(1, 'Each counter needs a label.').max(60), value: z.string().trim().max(20) })).max(6) }),
]);

const dropFiles = async (keys: string[]) => { for (const k of keys) await env.CACHE.delete(`file:${k}`).catch(() => {}); };

export const POST: APIRoute = async ({ request, locals }) => {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: parsed.error.issues[0]?.message ?? 'Invalid request.' }, 400);
  const b = parsed.data;
  const d = db();
  let message = 'Saved.';
  let target: string | null = null;

  if (b.action === 'save') {
    const o = b.offering;
    const slug = toSlug(o.slug || o.name);
    if (!slug) return json({ error: 'Choose a web address (letters and numbers).' }, 400);
    const clash = await d.query.offerings.findFirst({ where: o.id ? and(eq(offerings.slug, slug), ne(offerings.id, o.id)) : eq(offerings.slug, slug), columns: { id: true } });
    if (clash) return json({ error: `The address /products/${slug}/ is already used. Choose another.` }, 400);
    const values = { ...o, slug, gallery: JSON.stringify(o.gallery), links: JSON.stringify(o.links), files: JSON.stringify(o.files), updatedAt: new Date() };
    delete (values as { id?: number }).id;
    let id = o.id;
    if (id) {
      const before = await getById(id);
      if (!before) return json({ error: 'Not found.' }, 404);
      await d.update(offerings).set(values).where(eq(offerings.id, id));
      // Files removed from the page are deleted from storage.
      await dropFiles(before.files.map((f) => f.key).filter((k) => !o.files.some((f) => f.key === k)));
      if (before.slug !== slug) await refreshProducts(before.slug);
      message = `${o.name} updated.`;
    } else {
      id = (await d.insert(offerings).values(values).returning({ id: offerings.id }))[0]!.id;
      message = `${o.name} added${o.published ? '' : ' (hidden until you publish it)'}.`;
    }
    await refreshProducts(slug);
    target = String(id);
    await audit(locals.user!.id, 'products:save', target, slug);
    return json({ message, id, slug });
  }
  if (b.action === 'publish' || b.action === 'delete') {
    const o = await getById(b.id);
    if (!o) return json({ error: 'Not found.' }, 404);
    if (b.action === 'publish') {
      await d.update(offerings).set({ published: b.published, updatedAt: new Date() }).where(eq(offerings.id, b.id));
      message = b.published ? `${o.name} is now shown.` : `${o.name} is hidden.`;
    } else {
      await d.delete(offerings).where(eq(offerings.id, b.id));
      await dropFiles(o.files.map((f) => f.key));
      message = `${o.name} deleted.`;
    }
    await refreshProducts(o.slug);
    target = String(b.id);
  } else if (b.action === 'stats') {
    await setSetting('products_stats', JSON.stringify(b.stats));
    await refreshProducts();
    message = 'Counters saved.';
  } else {
    await setSetting('products_page_open', String(b.open));
    await refreshProducts();
    message = b.open ? 'The Products page is now public.' : 'The Products page is turned off (visitors get "page not found").';
  }
  await audit(locals.user!.id, `products:${b.action}`, target, null);
  return json({ message });
};
