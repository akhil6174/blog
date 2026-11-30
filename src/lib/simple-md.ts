/**
 * A small, safe Markdown renderer for admin-written product and service pages (D-053). Everything is escaped first,
 * then a limited set of syntax is turned into HTML: headings (## and ###), paragraphs, lists (- and 1.), **bold**,
 * *italic*, `code`, fenced code blocks, links [text](https://...), images ![alt](/media/...) and > quotes.
 * Links and images only accept https:// or site paths, so no script can get in. Pure: unit tested.
 */
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const safeHref = (u: string) => (/^(https:\/\/[^\s"'<>]+|\/[^\s"'<>]*|mailto:[^\s"'<>]+)$/.test(u) ? u : null);
const safeSrc = (u: string) => (/^(https:\/\/[^\s"'<>]+|\/media\/[a-z0-9]+\.(webp|jpg|png))$/.test(u) ? u : null);

function inline(raw: string): string {
  // Code spans first, so their contents are left alone.
  const parts = raw.split(/(`[^`]+`)/g);
  return parts.map((p) => {
    if (/^`[^`]+`$/.test(p)) return `<code>${esc(p.slice(1, -1))}</code>`;
    let s = esc(p);
    s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_m, alt: string, url: string) => {
      const src = safeSrc(url.replace(/&amp;/g, '&'));
      return src ? `<img src="${src}" alt="${alt}" loading="lazy">` : alt;
    });
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, text: string, url: string) => {
      const href = safeHref(url.replace(/&amp;/g, '&'));
      if (!href) return text;
      const ext = href.startsWith('https://');
      return `<a href="${href}"${ext ? ' target="_blank" rel="noopener"' : ''}>${text}</a>`;
    });
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[\s(])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
    return s;
  }).join('');
}

export function renderSimpleMarkdown(md: string | null | undefined): string {
  const lines = (md ?? '').replace(/\r\n?/g, '\n').split('\n');
  const out: string[] = [];
  let para: string[] = [];
  let list: { type: 'ul' | 'ol'; items: string[] } | null = null;
  const flushPara = () => { if (para.length) { out.push(`<p>${inline(para.join(' '))}</p>`); para = []; } };
  const flushList = () => { if (list) { out.push(`<${list.type}>${list.items.map((i) => `<li>${inline(i)}</li>`).join('')}</${list.type}>`); list = null; } };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (/^```/.test(line)) {
      flushPara(); flushList();
      const code: string[] = [];
      for (i++; i < lines.length && !/^```/.test(lines[i]!); i++) code.push(lines[i]!);
      out.push(`<pre><code>${esc(code.join('\n'))}</code></pre>`);
      continue;
    }
    const h = /^(#{2,3})\s+(.+)$/.exec(line);
    if (h) { flushPara(); flushList(); out.push(`<h${h[1]!.length}>${inline(h[2]!.trim())}</h${h[1]!.length}>`); continue; }
    const ul = /^\s*[-*]\s+(.+)$/.exec(line);
    const ol = /^\s*\d+[.)]\s+(.+)$/.exec(line);
    if (ul || ol) {
      flushPara();
      const type = ul ? 'ul' : 'ol';
      if (!list || list.type !== type) { flushList(); list = { type, items: [] }; }
      list.items.push((ul ?? ol)![1]!);
      continue;
    }
    const q = /^>\s?(.*)$/.exec(line);
    if (q) { flushPara(); flushList(); out.push(`<blockquote><p>${inline(q[1]!)}</p></blockquote>`); continue; }
    if (!line.trim()) { flushPara(); flushList(); continue; }
    flushList();
    para.push(line.trim());
  }
  flushPara(); flushList();
  return out.join('\n');
}

/** "My Chrome Extension!" -> "my-chrome-extension" */
export const toSlug = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

/** Files that may be offered for download from the site. */
export const FILE_TYPES: Record<string, string> = {
  zip: 'application/zip', pdf: 'application/pdf', crx: 'application/x-chrome-extension', xpi: 'application/x-xpinstall',
  vsix: 'application/vsix', apk: 'application/vnd.android.package-archive',
};
export const FILE_MAX_BYTES = 20_000_000;
export const safeFileName = (n: string) => n.replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'download';
export const fileExt = (n: string) => (/\.([a-z0-9]+)$/i.exec(n)?.[1] ?? '').toLowerCase();
