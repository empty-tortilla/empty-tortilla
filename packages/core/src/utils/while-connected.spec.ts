import { describe, expect, it, vi } from 'vitest';
import { whileConnected } from './while-connected';

/** A setup that counts how often it is wired and torn down. */
function counted() {
  const teardown = vi.fn();
  const setup = vi.fn(() => teardown);
  return { setup, teardown, wiring: whileConnected(setup) };
}

describe('whileConnected', () => {
  it('the first connect, before load, wires nothing', () => {
    const { setup, wiring } = counted();
    expect(wiring.resume()).toBe(false);
    expect(setup).not.toHaveBeenCalled();
    expect(wiring.active).toBe(false);
  });

  it('start wires once; a second start or a resume while wired is a no-op', () => {
    const { setup, wiring } = counted();
    wiring.start();
    wiring.start();
    expect(wiring.resume()).toBe(false);
    expect(setup).toHaveBeenCalledTimes(1);
    expect(wiring.active).toBe(true);
  });

  it('a move — stop then resume — tears down and wires again', () => {
    const { setup, teardown, wiring } = counted();
    wiring.start();
    wiring.stop();
    expect(teardown).toHaveBeenCalledTimes(1);
    expect(wiring.active).toBe(false);
    expect(wiring.resume()).toBe(true);
    expect(setup).toHaveBeenCalledTimes(2);
    wiring.stop();
    wiring.stop();
    expect(teardown).toHaveBeenCalledTimes(2);
  });

  it('a disconnect before load leaves nothing to tear down', () => {
    const { teardown, wiring } = counted();
    wiring.stop();
    expect(teardown).not.toHaveBeenCalled();
  });

  it('restart re-wires while wired, and waits for resume while detached', () => {
    const { setup, teardown, wiring } = counted();
    wiring.restart();
    expect(setup).not.toHaveBeenCalled();
    wiring.start();
    wiring.restart();
    expect(teardown).toHaveBeenCalledTimes(1);
    expect(setup).toHaveBeenCalledTimes(2);
    wiring.stop();
    wiring.restart();
    expect(setup).toHaveBeenCalledTimes(2);
    wiring.resume();
    expect(setup).toHaveBeenCalledTimes(3);
  });

  it('a setup with nothing to wire still counts as wired', () => {
    const setup = vi.fn(() => undefined);
    const wiring = whileConnected(setup);
    wiring.start();
    expect(wiring.active).toBe(true);
    wiring.stop();
    expect(wiring.resume()).toBe(true);
    expect(setup).toHaveBeenCalledTimes(2);
  });
});
