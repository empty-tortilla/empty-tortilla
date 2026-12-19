import { LIVE_MODES, liveAttrs, liveMode } from './live';

describe('liveMode', () => {
  it('keeps each of the three modes', () => {
    for (const mode of LIVE_MODES) expect(liveMode(mode, 'polite')).toBe(mode);
  });

  it('falls back for undefined, a typo or another type', () => {
    expect(liveMode(undefined, 'assertive')).toBe('assertive');
    expect(liveMode('loud', 'polite')).toBe('polite');
    expect(liveMode(true, 'off')).toBe('off');
  });
});

describe('liveAttrs', () => {
  it('with no role, picks status or alert from the mode', () => {
    expect(liveAttrs('polite', 'off')).toEqual({ role: 'status', 'aria-live': 'polite' });
    expect(liveAttrs('assertive', 'off')).toEqual({ role: 'alert', 'aria-live': 'assertive' });
    expect(liveAttrs('off', 'polite')).toEqual({ role: 'status', 'aria-live': 'off' });
  });

  it('uses the fallback when the value is not a mode', () => {
    expect(liveAttrs(undefined, 'assertive')).toEqual({ role: 'alert', 'aria-live': 'assertive' });
  });

  it('an alert region loses its role only when off', () => {
    expect(liveAttrs('polite', 'polite', { role: 'alert' })).toEqual({
      role: 'alert',
      'aria-live': 'polite',
    });
    expect(liveAttrs('assertive', 'polite', { role: 'alert' })).toEqual({
      role: 'alert',
      'aria-live': 'assertive',
    });
    expect(liveAttrs('off', 'polite', { role: 'alert' })).toEqual({
      role: undefined,
      'aria-live': 'off',
    });
  });

  it('keeps any other role and only changes aria-live', () => {
    expect(liveAttrs('off', 'polite', { role: 'log' })).toEqual({
      role: 'log',
      'aria-live': 'off',
    });
    expect(liveAttrs('polite', 'off', { role: 'timer' })).toEqual({
      role: 'timer',
      'aria-live': 'polite',
    });
  });

  it('with role false, sets aria-live alone', () => {
    expect(liveAttrs('assertive', 'polite', { role: false })).toEqual({ 'aria-live': 'assertive' });
  });

  it('offIsNone drops the region when off, and nothing else', () => {
    expect(liveAttrs('off', 'polite', { offIsNone: true })).toEqual({});
    expect(liveAttrs('polite', 'off', { offIsNone: true })).toEqual({
      role: 'status',
      'aria-live': 'polite',
    });
  });
});
