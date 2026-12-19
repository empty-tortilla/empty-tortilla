import {
  COMPOSER_FORMATS,
  DEFAULT_FORMAT_LABELS,
  FORMAT_EXEC_COMMAND,
  normalizeLinkUrl,
} from './formats';

describe('normalizeLinkUrl', () => {
  it('keeps web, mail and phone addresses as typed (trimmed)', () => {
    expect(normalizeLinkUrl('  https://example.com/a?b#c ')).toBe('https://example.com/a?b#c');
    expect(normalizeLinkUrl('HTTP://Example.com')).toBe('HTTP://Example.com');
    expect(normalizeLinkUrl('mailto:ada@example.com')).toBe('mailto:ada@example.com');
    expect(normalizeLinkUrl('tel:+44 (20)')).toBeNull(); // a space is never an address
    expect(normalizeLinkUrl('tel:+44-(20)-7946')).toBe('tel:+44-(20)-7946');
  });

  it('gives a bare host https://', () => {
    expect(normalizeLinkUrl('example.com')).toBe('https://example.com');
    expect(normalizeLinkUrl('www.example.co.uk/path?q=1')).toBe(
      'https://www.example.co.uk/path?q=1',
    );
    expect(normalizeLinkUrl('localhost.dev:8080')).toBe('https://localhost.dev:8080');
  });

  it('refuses everything else', () => {
    for (const bad of [
      '',
      '   ',
      'javascript:alert(1)',
      'data:text/html,x',
      'hello world',
      'word',
      'mailto:nobody',
      'mailto:a@b@c',
      'tel:12',
      'tel:abc',
      'https://',
      'http:// spaced.com',
      '-bad.com',
    ])
      expect(normalizeLinkUrl(bad)).toBeNull();
    expect(normalizeLinkUrl(undefined as unknown as string)).toBeNull();
  });
});

describe('the format tables', () => {
  it('label every format and map only the one-command formats to execCommand', () => {
    for (const f of COMPOSER_FORMATS) expect(DEFAULT_FORMAT_LABELS[f]).toBeTruthy();
    expect(Object.keys(FORMAT_EXEC_COMMAND).sort()).toEqual(
      ['bold', 'bulletList', 'italic', 'numberedList'].sort(),
    );
  });
});
