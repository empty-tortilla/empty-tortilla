import { sanitizeHref } from './sanitize-href';
import { sanitizeUrl } from './sanitize-html';

describe('sanitizeHref', () => {
  it('preserves safe schemes', () => {
    expect(sanitizeHref('https://example.com')).toBe('https://example.com');
    expect(sanitizeHref('http://example.com')).toBe('http://example.com');
    expect(sanitizeHref('mailto:a@b.com')).toBe('mailto:a@b.com');
    expect(sanitizeHref('tel:+15555550100')).toBe('tel:+15555550100');
  });

  it('preserves relative URLs and fragments', () => {
    expect(sanitizeHref('/docs')).toBe('/docs');
    expect(sanitizeHref('./page')).toBe('./page');
    expect(sanitizeHref('page')).toBe('page');
    expect(sanitizeHref('#hash')).toBe('#hash');
    expect(sanitizeHref('?q=1')).toBe('?q=1');
  });

  it('strips javascript: and other dangerous schemes', () => {
    expect(sanitizeHref('javascript:alert(1)')).toBeUndefined();
    expect(sanitizeHref('JAVASCRIPT:alert(1)')).toBeUndefined();
    expect(sanitizeHref(' javascript:alert(1)')).toBeUndefined();
    expect(sanitizeHref('data:text/html,<script>alert(1)</script>')).toBeUndefined();
    expect(sanitizeHref('vbscript:msgbox(1)')).toBeUndefined();
  });

  it('treats a missing href (null, undefined from a framework binding) as empty', () => {
    expect(sanitizeHref(null as unknown as string)).toBeUndefined();
    expect(sanitizeHref(undefined as unknown as string)).toBeUndefined();
  });

  it('returns undefined for empty strings', () => {
    expect(sanitizeHref('')).toBeUndefined();
    expect(sanitizeHref('   ')).toBeUndefined();
  });

  it('keeps relative URLs whose query or fragment holds a colon (no slash before it)', () => {
    expect(sanitizeHref('?start=10:30')).toBe('?start=10:30');
    expect(sanitizeHref('#step:2')).toBe('#step:2');
    expect(sanitizeHref('page?t=10:30')).toBe('page?t=10:30');
  });

  it('refuses a scheme hidden by tabs, newlines or leading controls, as browsers strip them', () => {
    expect(sanitizeHref('java\tscript:alert(1)')).toBeUndefined();
    expect(sanitizeHref('java\nscript:alert(1)')).toBeUndefined();
    expect(sanitizeHref('\u0000javascript:x')).toBeUndefined();
  });

  it('is the same policy as sanitizeUrl, the rich-text sanitiser’s URL check', () => {
    for (const url of ['https://x.test', '?a=1:2', 'java\tscript:x', 'data:x', ' tel:1 ']) {
      expect(sanitizeHref(url)).toBe(sanitizeUrl(url));
    }
  });
});
