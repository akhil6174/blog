/**
 * GET /files/<key>/<name> : a download offered on a product page (D-053), streamed from KV. Always sent as a
 * download (never shown in the page), with the stored type and name. Cached by browsers for a day.
 */
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';

export const prerender = false;

export const GET: APIRoute = async ({ params }) => {
  const key = params.key ?? '';
  if (!/^[a-f0-9]{24}$/.test(key)) return new Response('Not found', { status: 404 });
  const { value, metadata } = await env.CACHE.getWithMetadata<{ name: string; type: string; size: number }>(`file:${key}`, 'stream');
  if (!value || !metadata || metadata.name !== params.name) return new Response('Not found', { status: 404 });
  return new Response(value, {
    headers: {
      'content-type': metadata.type,
      'content-length': String(metadata.size),
      'content-disposition': `attachment; filename="${metadata.name}"`,
      'x-content-type-options': 'nosniff',
      'x-robots-tag': 'noindex',
      'cache-control': 'public, max-age=86400',
    },
  });
};
