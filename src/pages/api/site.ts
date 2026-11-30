/**
 * GET /api/site : small public switches the static header and footer need (D-053): whether the Products page is on.
 * Edge-cached and purged when the admin changes it.
 */
import type { APIRoute } from 'astro';
import { getSettingBool } from '../../lib/db/settings';

export const prerender = false;

export const GET: APIRoute = async () =>
  Response.json({ products: await getSettingBool('products_page_open') }, { headers: { 'cache-control': 'public, max-age=300', 'x-robots-tag': 'noindex' } });
