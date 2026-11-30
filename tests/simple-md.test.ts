import { describe, expect, it } from 'vitest';
import { fileExt, FILE_TYPES, renderSimpleMarkdown, safeFileName, toSlug } from '../src/lib/simple-md';

describe('simple Markdown for product pages', () => {
  it('renders headings, lists, bold, code and links', () => {
    const html = renderSimpleMarkdown('## What it does\n- Saves **all** tabs\n- Works `offline`\n\n1. Download\n2. Install\n\nSee [the docs](https://example.com/docs).');
    expect(html).toContain('<h2>What it does</h2>');
    expect(html).toContain('<ul><li>Saves <strong>all</strong> tabs</li><li>Works <code>offline</code></li></ul>');
    expect(html).toContain('<ol><li>Download</li><li>Install</li></ol>');
    expect(html).toContain('<a href="https://example.com/docs" target="_blank" rel="noopener">the docs</a>');
  });
  it('renders code blocks without formatting inside', () => {
    expect(renderSimpleMarkdown('```\nconst a = **b** < 3;\n```')).toBe('<pre><code>const a = **b** &lt; 3;</code></pre>');
  });
  it('escapes HTML and blocks unsafe links and images', () => {
    const html = renderSimpleMarkdown('<script>alert(1)</script>\n\n[x](javascript:alert(1)) ![a](https://e.com/x.png) ![b](data:image/png;base64,AAA)');
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).not.toContain('javascript:');
    expect(html).not.toContain('data:image');
    expect(html).toContain('<img src="https://e.com/x.png" alt="a" loading="lazy">');
  });
  it('makes addresses and safe file names', () => {
    expect(toSlug('My Chrome Extension!')).toBe('my-chrome-extension');
    expect(safeFileName('tab saver v1.2 (final).zip')).toBe('tab-saver-v1.2-final-.zip');
    expect(fileExt('a.ZIP')).toBe('zip');
    expect(FILE_TYPES.exe).toBeUndefined();
  });
});
