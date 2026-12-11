/**
 * Products and services (D-053): stored in D1 (offerings), shown on /products/ and /products/<slug>/, managed on
 * /admin/products. Download files live in KV under "file:<key>" (src/pages/files/[key]/[name].ts).
 */
import { asc, eq } from 'drizzle-orm';
import { db, offerings } from './db';
import { purgePaths } from './cache';

export type Offering = typeof offerings.$inferSelect;
export type Link = { label: string; url: string };
export type FileItem = { label: string; key: string; name: string; size: number; type: string };
export type OfferingView = Omit<Offering, 'gallery' | 'links' | 'files'> & { gallery: string[]; links: Link[]; files: FileItem[] };

const parse = <T>(s: string | null | undefined, fallback: T): T => { try { const v = JSON.parse(s ?? ''); return Array.isArray(v) ? (v as T) : fallback; } catch { return fallback; } };
export const view = (o: Offering): OfferingView => ({ ...o, gallery: parse<string[]>(o.gallery, []), links: parse<Link[]>(o.links, []), files: parse<FileItem[]>(o.files, []) });

export const productPath = (slug: string) => `/products/${slug}/`;
/** Images that ship with the site (public/images/products/) as well as admin uploads (/media/...). */
export const SITE_IMAGE = /^\/images\/products\/[a-z0-9-]+\.(webp|png|jpg|svg)$/;

export type Stat = { label: string; value: string };
/** Counters for /products/ from the setting products_stats; rows without a value are left out. */
export function parseStats(raw: string | null | undefined): Stat[] {
  try {
    const v = JSON.parse(raw ?? '[]');
    return Array.isArray(v) ? v.filter((x) => x && typeof x.label === 'string' && typeof x.value === 'string').map((x) => ({ label: x.label.slice(0, 60), value: x.value.slice(0, 20) })).slice(0, 6) : [];
  } catch { return []; }
}
export const fileUrl = (f: Pick<FileItem, 'key' | 'name'>) => `/files/${f.key}/${f.name}`;
export const refreshProducts = (slug?: string) => purgePaths(['/products/', '/api/site', '/sitemap-community.xml', ...(slug ? [productPath(slug)] : [])]).catch(() => {});

export async function listAll(): Promise<OfferingView[]> {
  return (await db().select().from(offerings).orderBy(asc(offerings.kind), asc(offerings.sort), asc(offerings.name))).map(view);
}

export async function publicOfferings(): Promise<{ products: OfferingView[]; services: OfferingView[] }> {
  const rows = (await db().select().from(offerings).where(eq(offerings.published, true)).orderBy(asc(offerings.sort), asc(offerings.name))).map(view);
  return { products: rows.filter((r) => r.kind === 'product'), services: rows.filter((r) => r.kind === 'service') };
}

export async function getBySlug(slug: string): Promise<OfferingView | null> {
  const r = await db().query.offerings.findFirst({ where: eq(offerings.slug, slug) });
  return r ? view(r) : null;
}

export async function getById(id: number): Promise<OfferingView | null> {
  const r = await db().query.offerings.findFirst({ where: eq(offerings.id, id) });
  return r ? view(r) : null;
}
