import {
  clampTo,
  decimalPlaces,
  percentOf,
  rangeKeyMove,
  roundToPrecision,
  lastOnStep,
  snapToStep,
  stepFrom,
} from './range-value';

const kd = (
  key: string,
  m: Partial<Record<'shiftKey' | 'ctrlKey' | 'altKey' | 'metaKey', boolean>> = {},
) => ({
  key,
  shiftKey: false,
  ctrlKey: false,
  altKey: false,
  metaKey: false,
  ...m,
});

describe('range-value', () => {
  it('counts decimals, exponent notation included', () => {
    expect(decimalPlaces(1)).toBe(0);
    expect(decimalPlaces(0.1)).toBe(1);
    expect(decimalPlaces(0.25)).toBe(2);
    expect(decimalPlaces(1e-7)).toBe(7);
    expect(decimalPlaces(NaN)).toBe(0);
  });

  it('rounds to the precision of its inputs', () => {
    expect(roundToPrecision(0.1 + 0.2, 0.1)).toBe(0.3);
    expect(roundToPrecision(1.005 + 0.01, 0.01, 1.005)).toBe(1.015);
  });

  it('steps without float drift and inside the reach', () => {
    let v = 0;
    for (let i = 0; i < 3; i++) v = stepFrom(v, 1, 0.1, 0, 1);
    expect(v).toBe(0.3);
    expect(stepFrom(0.95, 1, 0.1, 0, 1)).toBe(1);
    expect(stepFrom(0.05, -1, 0.1, 0, 1)).toBe(0);
  });

  it('snaps to the step grid from min, at the step precision', () => {
    expect(snapToStep(0.31, 0.1, 0, 1)).toBe(0.3);
    expect(snapToStep(7, 5, 1, 100)).toBe(6);
    expect(snapToStep(120, 1, 0, 100)).toBe(100);
    expect(snapToStep(3, 0, 0, 10)).toBe(3);
  });

  it('stops at the last on-grid value below an off-grid max, as a native range does', () => {
    expect(lastOnStep(10, 0, 95)).toBe(90);
    expect(lastOnStep(0.1, 0, 0.3)).toBe(0.3);
    expect(lastOnStep(10, 5, 5)).toBe(5);
    expect(snapToStep(95, 10, 0, 95)).toBe(90);
    expect(snapToStep(33, 10, 0, 100)).toBe(30);
  });

  it('clamps and gives a percent, 0 for an empty span', () => {
    expect(clampTo(5, 0, 3)).toBe(3);
    expect(percentOf(25, 0, 50)).toBe(50);
    expect(percentOf(80, 0, 50)).toBe(100);
    expect(percentOf(1, 1, 1)).toBe(0);
  });

  it('maps the APG slider keys', () => {
    expect(rangeKeyMove(kd('ArrowUp'))).toEqual({ kind: 'step', dir: 1, large: false });
    expect(rangeKeyMove(kd('ArrowLeft', { shiftKey: true }))).toEqual({
      kind: 'step',
      dir: -1,
      large: true,
    });
    expect(rangeKeyMove(kd('PageDown'))).toEqual({ kind: 'step', dir: -1, large: true });
    expect(rangeKeyMove(kd('Home'))).toEqual({ kind: 'edge', dir: -1 });
    expect(rangeKeyMove(kd('End'))).toEqual({ kind: 'edge', dir: 1 });
    expect(rangeKeyMove(kd('a'))).toBeUndefined();
    // A logical key passed in place of e.key (RTL): the caller's mapping wins.
    expect(rangeKeyMove(kd('ArrowLeft'), 'ArrowRight')).toEqual({
      kind: 'step',
      dir: 1,
      large: false,
    });
  });

  it('leaves Alt, Ctrl and Meta combinations to the browser', () => {
    expect(rangeKeyMove(kd('ArrowLeft', { altKey: true }))).toBeUndefined();
    expect(rangeKeyMove(kd('Home', { ctrlKey: true }))).toBeUndefined();
    expect(rangeKeyMove(kd('ArrowRight', { metaKey: true }))).toBeUndefined();
  });
});
