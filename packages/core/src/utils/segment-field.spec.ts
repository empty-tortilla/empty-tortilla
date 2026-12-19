import { createSegmentEditor, type SegmentEditorOwner } from './segment-field';
import type { SegmentShape, SegmentState, SegmentType } from './date-segments';

/**
 * The segment editor on its own, with a stand-in owner: what each key (or on-screen-keyboard
 * `beforeinput`) does to the state, to focus and to the event's default.
 */
const TIME: SegmentShape[] = [
  { type: 'hour' },
  { type: 'literal', value: ':' },
  { type: 'minute' },
  { type: 'literal', value: ' ' },
  { type: 'dayPeriod' },
] as SegmentShape[];
const DATE: SegmentShape[] = [
  { type: 'month' },
  { type: 'literal', value: '/' },
  { type: 'day' },
  { type: 'literal', value: '/' },
  { type: 'year' },
] as SegmentShape[];

function setup(shape: SegmentShape[], initial: SegmentState = {}, readonly = false) {
  let state: SegmentState = { ...initial };
  const focused: SegmentType[] = [];
  const commits: SegmentState[] = [];
  const owner: SegmentEditorOwner = {
    getShape: () => shape,
    getState: () => state,
    setState: (patch, commit) => {
      state = { ...state, ...patch };
      if (commit) commits.push(state);
    },
    getHourCycle: () => 12,
    isReadonly: () => readonly,
    segmentEl: (type) => ({ focus: () => focused.push(type) }) as unknown as HTMLElement,
  };
  const editor = createSegmentEditor(owner);
  return { editor, focused, commits, state: () => state };
}

/** A keydown-shaped object (no DOM `KeyboardEvent` here); `prevented` reads back the default. */
function key(init: Partial<KeyboardEvent> & { key: string }) {
  let prevented = false;
  const e = {
    shiftKey: false,
    ctrlKey: false,
    altKey: false,
    metaKey: false,
    isComposing: false,
    keyCode: 0,
    currentTarget: null,
    ...init,
    preventDefault: () => (prevented = true),
  } as unknown as KeyboardEvent;
  return { e, prevented: () => prevented };
}

function beforeinput(
  inputType: string,
  data: string | null = null,
  currentTarget: unknown = null,
  cancelable = true,
) {
  let prevented = false;
  const e = {
    inputType,
    data,
    cancelable,
    currentTarget,
    preventDefault: () => (prevented = true),
  } as unknown as InputEvent;
  return { e, prevented: () => prevented };
}

function input(
  inputType: string,
  data: string | null,
  currentTarget: unknown,
  isComposing = false,
) {
  return { inputType, data, isComposing, currentTarget } as unknown as InputEvent;
}

function composition(data: string | null, currentTarget: unknown) {
  return { data, currentTarget } as unknown as CompositionEvent;
}

/**
 * A segment element stand-in (no DOM here): one text node Stencil rendered, which a browser
 * edit can rewrite and add stray nodes next to (`write`).
 */
function segment(text: string) {
  const node = { nodeType: 3, data: text };
  const el = {
    childNodes: [node] as unknown[],
    replaceChildren(...nodes: unknown[]) {
      el.childNodes = nodes;
    },
  };
  return {
    el,
    node,
    write(data: string, stray?: string) {
      node.data = data;
      if (stray) el.childNodes = [...el.childNodes, { nodeType: 3, data: stray }];
    },
    text: () => (el.childNodes as { data: string }[]).map((n) => n.data).join(''),
  };
}

describe('createSegmentEditor', () => {
  describe('modifier shortcuts are the browser’s', () => {
    it('Ctrl+P on the period neither sets PM nor cancels print', () => {
      const t = setup(TIME, { hour: 10, minute: 30, dayPeriod: 'AM' });
      const k = key({ key: 'p', ctrlKey: true });
      expect(t.editor.handleKeyDown(k.e, 'dayPeriod')).toBe(false);
      expect(k.prevented()).toBe(false);
      expect(t.state().dayPeriod).toBe('AM');
    });

    it('Ctrl+1, Meta+5 and Ctrl+0 type nothing; Alt+ArrowLeft and Ctrl+ArrowUp do nothing', () => {
      const t = setup(DATE, { month: 11, day: 2, year: 2026 });
      for (const init of [
        { key: '1', ctrlKey: true },
        { key: '5', metaKey: true },
        { key: '0', ctrlKey: true },
        { key: 'ArrowLeft', altKey: true },
        { key: 'ArrowUp', ctrlKey: true },
        { key: 'Backspace', altKey: true },
      ]) {
        const k = key(init);
        expect(t.editor.handleKeyDown(k.e, 'day')).toBe(false);
        expect(k.prevented()).toBe(false);
      }
      expect(t.state()).toEqual({ month: 11, day: 2, year: 2026 });
      expect(t.focused).toEqual([]);
    });

    it('a keydown an IME (or an on-screen keyboard) owns is left to beforeinput', () => {
      const t = setup(DATE);
      const k = key({ key: 'Unidentified', keyCode: 229 });
      expect(t.editor.handleKeyDown(k.e, 'month')).toBe(false);
      expect(k.prevented()).toBe(false);
    });
  });

  describe('read-only', () => {
    it('cancels the editing keys only: digits, a/p, arrows up/down, Home/End, Backspace', () => {
      const t = setup(TIME, { hour: 9, minute: 30, dayPeriod: 'AM' }, true);
      for (const k of ['3', 'p', 'A', 'ArrowUp', 'Home', 'Backspace']) {
        const ev = key({ key: k });
        expect(t.editor.handleKeyDown(ev.e, 'hour')).toBe(true);
        expect(ev.prevented()).toBe(true);
      }
      expect(t.state()).toEqual({ hour: 9, minute: 30, dayPeriod: 'AM' });
    });

    it('leaves letters other than a/p, Ctrl+F, Ctrl+C and Enter alone (Enter reaches the owner)', () => {
      const t = setup(DATE, { month: 3, day: 16, year: 2026 }, true);
      for (const init of [
        { key: 'k' },
        { key: 'f', ctrlKey: true },
        { key: 'c', ctrlKey: true },
        { key: 'l', ctrlKey: true },
        { key: 'Enter' },
        { key: 'Escape' },
      ]) {
        const ev = key(init);
        expect(t.editor.handleKeyDown(ev.e, 'day')).toBe(false);
        expect(ev.prevented()).toBe(false);
      }
    });
  });

  it('takes the locale’s own digits: Arabic-Indic ٣ is 3', () => {
    const t = setup(DATE);
    const k = key({ key: '٣' });
    expect(t.editor.handleKeyDown(k.e, 'month')).toBe(true);
    expect(k.prevented()).toBe(true);
    expect(t.state().month).toBe(3);
    expect(t.focused).toEqual(['day']);
  });

  describe('beforeinput (on-screen keyboards)', () => {
    it('insertText digits fill the segment and move on, the rest flowing into the next', () => {
      const t = setup(DATE);
      const b = beforeinput('insertText', '0315');
      t.editor.handleBeforeInput(b.e, 'month');
      expect(b.prevented()).toBe(true);
      expect(t.state()).toEqual({ month: 3, day: 15 });
      expect(t.focused).toEqual(['day', 'year']);
    });

    it('a/p on the period; letters elsewhere are dropped', () => {
      const t = setup(TIME, { hour: 9, minute: 30 });
      t.editor.handleBeforeInput(beforeinput('insertText', 'p').e, 'dayPeriod');
      expect(t.state().dayPeriod).toBe('PM');
      const b = beforeinput('insertText', 'x');
      t.editor.handleBeforeInput(b.e, 'hour');
      expect(b.prevented()).toBe(true);
      expect(t.state().hour).toBe(9);
    });

    it('deleteContentBackward clears; on an empty segment it moves back', () => {
      const t = setup(DATE, { month: 3, day: 16 });
      t.editor.handleBeforeInput(beforeinput('deleteContentBackward').e, 'day');
      expect(t.state().day).toBeUndefined();
      t.editor.handleBeforeInput(beforeinput('deleteContentBackward').e, 'day');
      expect(t.focused).toEqual(['month']);
    });

    it('a paste, a drop or a line break is cancelled and changes nothing', () => {
      const t = setup(DATE, { month: 3 });
      for (const type of ['insertFromPaste', 'insertFromDrop', 'insertParagraph']) {
        const b = beforeinput(type, null);
        t.editor.handleBeforeInput(b.e, 'month');
        expect(b.prevented()).toBe(true);
      }
      expect(t.state()).toEqual({ month: 3 });
    });

    it('an edit the browser would not let us cancel is undone on input', () => {
      const t = setup(DATE);
      const seg = segment('mm');
      const b = beforeinput('insertText', 'x', seg.el, false);
      t.editor.handleBeforeInput(b.e, 'month');
      seg.write('mmx', 'stray');
      t.editor.handleInput(input('insertText', 'x', seg.el), 'month');
      expect(seg.text()).toBe('mm');
      expect(seg.el.childNodes).toEqual([seg.node]);
      expect(t.state()).toEqual({});
    });
    it('read-only: cancelled, nothing typed', () => {
      const t = setup(DATE, { month: 3 }, true);
      const b = beforeinput('insertText', '5');
      t.editor.handleBeforeInput(b.e, 'month');
      expect(b.prevented()).toBe(true);
      expect(t.state()).toEqual({ month: 3 });
    });
  });
  describe('IME composition (a hardware keyboard with an IME left on, a composing soft keyboard)', () => {
    /** compositionstart → n × (beforeinput + DOM write + input) → compositionend, Chrome's order. */
    function compose(
      t: ReturnType<typeof setup>,
      type: SegmentType,
      seg: ReturnType<typeof segment>,
      updates: string[],
      firefoxOrder = false,
    ) {
      t.editor.handleCompositionStart(composition(null, seg.el), type);
      const before = seg.text();
      for (const data of updates) {
        t.editor.handleBeforeInput(
          beforeinput('insertCompositionText', data, seg.el, false).e,
          type,
        );
        seg.write(before + data, 'ime');
        if (!firefoxOrder || data !== updates[updates.length - 1]) {
          t.editor.handleInput(input('insertCompositionText', data, seg.el, true), type);
        }
      }
      const last = updates[updates.length - 1] ?? '';
      t.editor.handleCompositionEnd(composition(last, seg.el), type);
      if (firefoxOrder) t.editor.handleInput(input('insertCompositionText', last, seg.el), type);
    }

    it('a composed full-width １ types 1, once, and the segment keeps its own nodes', () => {
      const t = setup(DATE);
      const seg = segment('mm');
      compose(t, 'month', seg, ['１']);
      expect(t.state()).toEqual({ month: 1 });
      expect(seg.text()).toBe('mm');
      expect(seg.el.childNodes).toEqual([seg.node]);
    });

    it('nothing is typed while the composition is open; the committed text is typed at its end', () => {
      const t = setup(DATE);
      const seg = segment('mm');
      t.editor.handleCompositionStart(composition(null, seg.el), 'month');
      t.editor.handleBeforeInput(
        beforeinput('insertCompositionText', '１', seg.el, false).e,
        'month',
      );
      seg.write('mm１', 'ime');
      t.editor.handleInput(input('insertCompositionText', '１', seg.el, true), 'month');
      expect(t.state()).toEqual({});
      t.editor.handleBeforeInput(
        beforeinput('insertCompositionText', '１２', seg.el, false).e,
        'month',
      );
      seg.write('mm１２', 'ime');
      t.editor.handleInput(input('insertCompositionText', '１２', seg.el, true), 'month');
      expect(t.state()).toEqual({});
      t.editor.handleCompositionEnd(composition('１２', seg.el), 'month');
      expect(t.state()).toEqual({ month: 12 });
      expect(t.focused).toEqual(['day']);
      expect(seg.text()).toBe('mm');
      expect(seg.el.childNodes).toEqual([seg.node]);
    });

    it('Firefox order (input after compositionend) types once and leaves the nodes alone', () => {
      const t = setup(DATE);
      const seg = segment('mm');
      compose(t, 'month', seg, ['３'], true);
      expect(t.state()).toEqual({ month: 3 });
      expect(t.focused).toEqual(['day']);
      expect(seg.text()).toBe('mm');
    });

    it('a composing keyboard’s p sets PM on the period at once, and only once', () => {
      const t = setup(TIME, { hour: 9, minute: 30, dayPeriod: 'AM' });
      const seg = segment('AM');
      t.editor.handleCompositionStart(composition(null, seg.el), 'dayPeriod');
      t.editor.handleBeforeInput(
        beforeinput('insertCompositionText', 'p', seg.el, false).e,
        'dayPeriod',
      );
      seg.write('AMp', 'ime');
      t.editor.handleInput(input('insertCompositionText', 'p', seg.el, true), 'dayPeriod');
      expect(t.state().dayPeriod).toBe('PM');
      expect(seg.text()).toBe('AM');
      const commits = t.commits.length;
      t.editor.handleCompositionEnd(composition('p', seg.el), 'dayPeriod');
      expect(t.commits.length).toBe(commits);
    });

    it('a cancelled composition (empty commit) types nothing', () => {
      const t = setup(DATE, { month: 3 });
      const seg = segment('03');
      compose(t, 'month', seg, ['１', '']);
      expect(t.state()).toEqual({ month: 3 });
      expect(seg.text()).toBe('03');
    });

    it('read-only: a composition types nothing', () => {
      const t = setup(DATE, { month: 3 }, true);
      const seg = segment('03');
      compose(t, 'month', seg, ['５']);
      expect(t.state()).toEqual({ month: 3 });
    });
  });
});

describe('a two-digit year', () => {
  it('left with two digits is the year within fifty years of today, committed on blur', () => {
    const { editor, commits, state } = setup(DATE, { month: 3, day: 15 });
    editor.handleFocus('year');
    for (const d of ['2', '6']) editor.handleKeyDown(key({ key: d }).e, 'year');
    // Not complete yet: a four-digit year may follow.
    expect(commits).toHaveLength(0);
    editor.handleBlur('year');
    const year = new Date().getFullYear();
    const expected = 2026 > year + 50 ? 1926 : 2026 <= year - 50 ? 2126 : 2026;
    expect(state().year).toBe(expected);
    expect(commits.at(-1)!.year).toBe(expected);
  });

  it('four digits stay as typed', () => {
    const { editor, state } = setup(DATE, { month: 3, day: 15 });
    editor.handleFocus('year');
    for (const d of ['1', '9', '8', '5']) editor.handleKeyDown(key({ key: d }).e, 'year');
    editor.handleBlur('year');
    expect(state().year).toBe(1985);
  });
});

describe("the day period takes the locale's own letters", () => {
  it('ko 후 is PM, 전 is AM; a and p still work', () => {
    let state: SegmentState = { hour: 3, minute: 0 };
    const owner: SegmentEditorOwner = {
      getShape: () => TIME,
      getState: () => state,
      setState: (patch) => (state = { ...state, ...patch }),
      getHourCycle: () => 12,
      isReadonly: () => false,
      segmentEl: () => ({ focus: () => {} }) as unknown as HTMLElement,
      getLocale: () => 'ko',
    };
    const editor = createSegmentEditor(owner);
    expect(editor.handleKeyDown(key({ key: '후' }).e, 'dayPeriod' as SegmentType)).toBe(true);
    expect(state.dayPeriod).toBe('PM');
    editor.handleKeyDown(key({ key: '전' }).e, 'dayPeriod');
    expect(state.dayPeriod).toBe('AM');
    editor.handleKeyDown(key({ key: 'p' }).e, 'dayPeriod');
    expect(state.dayPeriod).toBe('PM');
  });
});
