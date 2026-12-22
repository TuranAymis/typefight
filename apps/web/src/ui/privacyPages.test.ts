import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (name: string) =>
  readFileSync(new URL(`../../public/${name}`, import.meta.url), 'utf8');

const pages = { 'gizlilik.html': read('gizlilik.html'), 'privacy.html': read('privacy.html') };

const count = (html: string, tag: string) => html.split(`<${tag}`).length - 1;

describe('privacy pages', () => {
  it('say the same things in both languages: equal sections, list items and paragraphs', () => {
    const [tr, en] = Object.values(pages);
    for (const tag of ['h2>', 'li>', 'p>']) {
      expect(count(tr!, tag)).toBeGreaterThan(5);
      expect(count(tr!, tag)).toBe(count(en!, tag));
    }
  });

  it.each(Object.entries(pages))(
    '%s is complete and loads nothing from another site',
    (_, html) => {
      expect(html).toContain('mailto:aymis.dev@gmail.com');
      expect(html).not.toMatch(/&lt;|TODO|your contact/i);
      // The page promises that it loads nothing from Google: no script, no absolute address.
      expect(html).not.toMatch(/<script|https?:\/\//);
      for (const [, href] of html.matchAll(/href="([^"]+)"/g)) {
        expect(href).toMatch(/^(\.\/((gizlilik|privacy)\.html|legal\.css)?|mailto:.+)$/);
      }
    },
  );

  it('the stylesheet loads nothing either', () => {
    expect(read('legal.css')).not.toMatch(/@import|url\(/);
  });
});
