import { nextAnnouncement } from './sr-status';

describe('nextAnnouncement', () => {
  it('passes a new phrase through unchanged', () => {
    expect(nextAnnouncement('', 'a removed')).toBe('a removed');
    expect(nextAnnouncement(undefined, 'a removed')).toBe('a removed');
    expect(nextAnnouncement('b removed', 'a removed')).toBe('a removed');
  });

  it('changes a repeated phrase so the live region reads it again, every time', () => {
    const once = nextAnnouncement('', 'Moved');
    const twice = nextAnnouncement(once, 'Moved');
    const thrice = nextAnnouncement(twice, 'Moved');
    expect(once).toBe('Moved');
    expect(twice).toBe('Moved\u00a0');
    // The third repeat differs from the second too (the two local copies this replaced kept
    // the no-break space, so a third identical phrase was silent).
    expect(thrice).toBe('Moved');
  });

  it('an empty phrase clears the region', () => {
    expect(nextAnnouncement('Moved', '')).toBe('');
  });
});
