import { newSpecPage } from '@stencil/core/testing';
import { startPointerDrag } from './drag';

async function surface() {
  const page = await newSpecPage({ components: [], html: `<div id="pad"></div>` });
  return { page, el: page.doc.querySelector('#pad') as HTMLElement };
}

/** A pointer event as mock-doc can carry one: a plain Event with the pointer fields on it. */
function pointer(
  el: Element,
  type: string,
  init: Partial<
    Pick<PointerEvent, 'pointerId' | 'isPrimary' | 'pointerType' | 'clientX' | 'clientY'>
  > = {},
): PointerEvent {
  const e = new Event(type, { bubbles: true, cancelable: true }) as PointerEvent;
  Object.assign(e, {
    pointerId: 1,
    isPrimary: true,
    pointerType: 'touch',
    clientX: 0,
    clientY: 0,
    button: 0,
    ...init,
  });
  Object.defineProperty(e, 'currentTarget', { value: el });
  return e;
}

const fire = (el: Element, e: PointerEvent) => el.dispatchEvent(e);

describe('startPointerDrag', () => {
  it('tracks one pointer from down to up', async () => {
    const { el } = await surface();
    const moves: number[] = [];
    const ends: string[] = [];
    const ok = startPointerDrag(pointer(el, 'pointerdown'), {
      onMove: (e) => moves.push(e.clientX),
      onEnd: (e) => ends.push(e.type),
    });
    expect(ok).toBe(true);
    fire(el, pointer(el, 'pointermove', { clientX: 5 }));
    fire(el, pointer(el, 'pointermove', { clientX: 5, pointerId: 2 }));
    fire(el, pointer(el, 'pointerup', { clientX: 5 }));
    fire(el, pointer(el, 'pointermove', { clientX: 9 }));
    expect(moves).toEqual([5]);
    expect(ends).toEqual(['pointerup']);
  });

  it('lets a second finger drag another surface (the guard is per owner, never global)', async () => {
    const page = await newSpecPage({
      components: [],
      html: `<div id="a"></div><div id="b"></div>`,
    });
    const a = page.doc.querySelector('#a') as HTMLElement;
    const b = page.doc.querySelector('#b') as HTMLElement;
    const onA = vi.fn();
    const onB = vi.fn();
    expect(startPointerDrag(pointer(a, 'pointerdown'), { onMove: onA })).toBe(true);
    // Finger 2: non-primary, on a different control. It must not be refused.
    expect(
      startPointerDrag(pointer(b, 'pointerdown', { pointerId: 2, isPrimary: false }), {
        onMove: onB,
      }),
    ).toBe(true);
    fire(a, pointer(a, 'pointermove', { clientX: 3 }));
    fire(b, pointer(b, 'pointermove', { pointerId: 2, clientX: 4 }));
    expect(onA).toHaveBeenCalledTimes(1);
    expect(onB).toHaveBeenCalledTimes(1);
  });

  it('refuses a second pointer on another surface of the same owner', async () => {
    const page = await newSpecPage({
      components: [],
      html: `<div id="host"><i id="a"></i><i id="b"></i></div>`,
    });
    const host = page.doc.querySelector('#host') as HTMLElement;
    const a = page.doc.querySelector('#a') as HTMLElement;
    const b = page.doc.querySelector('#b') as HTMLElement;
    const second = vi.fn();
    expect(
      startPointerDrag(pointer(a, 'pointerdown'), { onMove: () => {} }, a, { owner: host }),
    ).toBe(true);
    expect(
      startPointerDrag(pointer(b, 'pointerdown', { pointerId: 2 }), { onMove: second }, b, {
        owner: host,
      }),
    ).toBe(false);
    fire(b, pointer(b, 'pointermove', { pointerId: 2, clientX: 4 }));
    expect(second).not.toHaveBeenCalled();
    // Released, another surface of the owner takes the next drag.
    fire(a, pointer(a, 'pointerup'));
    expect(
      startPointerDrag(pointer(b, 'pointerdown', { pointerId: 2 }), { onMove: second }, b, {
        owner: host,
      }),
    ).toBe(true);
  });

  it('refuses a second pointer while the target already has a drag', async () => {
    const { el } = await surface();
    const first = vi.fn();
    const second = vi.fn();
    expect(startPointerDrag(pointer(el, 'pointerdown'), { onMove: first })).toBe(true);
    // A pen next to the finger: primary of its own type, but the surface is taken.
    expect(
      startPointerDrag(pointer(el, 'pointerdown', { pointerId: 2, pointerType: 'pen' }), {
        onMove: second,
      }),
    ).toBe(false);
    fire(el, pointer(el, 'pointermove', { pointerId: 2, clientX: 4 }));
    fire(el, pointer(el, 'pointermove', { clientX: 6 }));
    expect(second).not.toHaveBeenCalled();
    expect(first).toHaveBeenCalledTimes(1);
    // Released, the surface takes a new drag.
    fire(el, pointer(el, 'pointerup'));
    expect(startPointerDrag(pointer(el, 'pointerdown', { pointerId: 3 }), { onMove: second })).toBe(
      true,
    );
  });

  it('replaces a leftover drag of the same pointer instead of locking the surface', async () => {
    const { el } = await surface();
    const stale = vi.fn();
    const fresh = vi.fn();
    startPointerDrag(pointer(el, 'pointerdown', { pointerType: 'mouse' }), { onMove: stale });
    // Its pointerup never reached the surface (no capture in this harness).
    expect(
      startPointerDrag(pointer(el, 'pointerdown', { pointerType: 'mouse' }), { onMove: fresh }),
    ).toBe(true);
    fire(el, pointer(el, 'pointermove', { clientX: 2 }));
    expect(stale).not.toHaveBeenCalled();
    expect(fresh).toHaveBeenCalledTimes(1);
  });

  it('hands pointercancel to onEnd so the caller can abort', async () => {
    const { el } = await surface();
    const ends: [string, boolean][] = [];
    startPointerDrag(pointer(el, 'pointerdown'), {
      onMove: () => {},
      onEnd: (e, started) => ends.push([e.type, started]),
    });
    fire(el, pointer(el, 'pointercancel'));
    expect(ends).toEqual([['pointercancel', true]]);
  });

  describe('activation', () => {
    it('distance: stays pending (no move, no start) until the gate opens', async () => {
      const { page, el } = await surface();
      const moves: number[] = [];
      const starts = vi.fn();
      const ends: boolean[] = [];
      startPointerDrag(
        pointer(el, 'pointerdown', { pointerType: 'mouse' }),
        { onMove: (e) => moves.push(e.clientX), onStart: starts, onEnd: (_e, s) => ends.push(s) },
        el,
        { distance: 4 },
      );
      fire(el, pointer(el, 'pointermove', { clientX: 2 }));
      expect(starts).not.toHaveBeenCalled();
      // Pending moves are watched on the document, so one over another element still counts.
      fire(page.doc.body, pointer(el, 'pointermove', { clientX: 6 }));
      expect(starts).toHaveBeenCalledTimes(1);
      expect(moves).toEqual([6]);
      fire(el, pointer(el, 'pointerup', { clientX: 6 }));
      expect(ends).toEqual([true]);
    });

    it('distance: a press released before the gate ends unstarted', async () => {
      const { page, el } = await surface();
      const ends: boolean[] = [];
      startPointerDrag(
        pointer(el, 'pointerdown', { pointerType: 'mouse' }),
        { onMove: () => {}, onEnd: (_e, s) => ends.push(s) },
        el,
        { distance: (dx) => dx > 10 },
      );
      fire(el, pointer(el, 'pointermove', { clientY: 30 }));
      fire(page.doc.body, pointer(el, 'pointerup'));
      expect(ends).toEqual([false]);
    });

    it('holdMs: touch starts after the hold, not on movement', async () => {
      vi.useFakeTimers();
      try {
        const { el } = await surface();
        const moves: number[] = [];
        const starts = vi.fn();
        startPointerDrag(
          pointer(el, 'pointerdown'),
          { onMove: (e) => moves.push(e.clientY), onStart: starts },
          el,
          { distance: 4, holdMs: 500 },
        );
        fire(el, pointer(el, 'pointermove', { clientY: 5 }));
        expect(starts).not.toHaveBeenCalled();
        expect(moves).toEqual([]);
        vi.advanceTimersByTime(500);
        expect(starts).toHaveBeenCalledTimes(1);
        fire(el, pointer(el, 'pointermove', { clientY: 40 }));
        expect(moves).toEqual([40]);
        // Held: a touchmove is cancelled, so the page does not scroll under the drag.
        const tm = new Event('touchmove', { bubbles: true, cancelable: true });
        el.dispatchEvent(tm);
        expect(tm.defaultPrevented).toBe(true);
      } finally {
        vi.useRealTimers();
      }
    });

    it('holdMs: moving before the hold abandons the press and leaves scrolling alone', async () => {
      vi.useFakeTimers();
      try {
        const { el } = await surface();
        const starts = vi.fn();
        const ends: boolean[] = [];
        startPointerDrag(
          pointer(el, 'pointerdown'),
          { onMove: () => {}, onStart: starts, onEnd: (_e, s) => ends.push(s) },
          el,
          { holdMs: 500 },
        );
        const tm = new Event('touchmove', { bubbles: true, cancelable: true });
        el.dispatchEvent(tm);
        expect(tm.defaultPrevented).toBe(false);
        fire(el, pointer(el, 'pointermove', { clientY: 30 }));
        expect(ends).toEqual([false]);
        vi.advanceTimersByTime(600);
        expect(starts).not.toHaveBeenCalled();
      } finally {
        vi.useRealTimers();
      }
    });

    it('holdMs applies to touch and pen only; a mouse uses the distance', async () => {
      const { el } = await surface();
      const starts = vi.fn();
      startPointerDrag(
        pointer(el, 'pointerdown', { pointerType: 'mouse' }),
        { onMove: () => {}, onStart: starts },
        el,
        { distance: 4, holdMs: 500 },
      );
      fire(el, pointer(el, 'pointermove', { clientX: 5 }));
      expect(starts).toHaveBeenCalledTimes(1);
    });
  });
});
