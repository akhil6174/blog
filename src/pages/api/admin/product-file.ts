/**
 * POST /api/admin/product-file?name=<file name> (body: the file) : upload a download for a product page (admin only,
 * via middleware) (D-053). Allowed: zip, pdf, crx, xpi, vsix, apk, up to 20 MB. The body is streamed straight into KV
 * (no copying in the Worker, so large files stay within the CPU limit). Returns { key, name, size, type }.
 */
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { audit } from '../../../lib/audit';
import { FILE_MAX_BYTES, FILE_TYPES, fileExt, safeFileName } from '../../../lib/simple-md';

export const prerender = false;
const json = (b: unknown, status = 200) => Response.json(b, { status, headers: { 'cache-control': 'no-store' } });

export const POST: APIRoute = async ({ request, url, locals }) => {
  const name = safeFileName(url.searchParams.get('name') ?? '');
  const ext = fileExt(name);
  const type = FILE_TYPES[ext];
  if (!type) return json({ error: `Allowed file types: ${Object.keys(FILE_TYPES).join(', ')}.` }, 400);
  const size = Number(request.headers.get('content-length') ?? '0');
  if (!size) return json({ error: 'Empty file.' }, 400);
  if (size > FILE_MAX_BYTES) return json({ error: `The file is ${(size / 1e6).toFixed(1)} MB; the limit is ${FILE_MAX_BYTES / 1e6} MB. Link to it on GitHub or a store instead.` }, 413);
  if (!request.body) return json({ error: 'No file received.' }, 400);
  const key = [...crypto.getRandomValues(new Uint8Array(12))].map((x) => x.toString(16).padStart(2, '0')).join('');
  await env.CACHE.put(`file:${key}`, request.body, { metadata: { name, type, size, at: Date.now() } });
  await audit(locals.user!.id, 'products:file', key, `${name} (${size} bytes)`);
  return json({ key, name, size, type });
};
