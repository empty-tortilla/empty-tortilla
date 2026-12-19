import { newSpecPage } from '@stencil/core/testing';
import {
  createOptionFocusHandOver,
  createRepresenter,
  isHandOverEvent,
  REPRESENT_MS,
} from './option-focus';

describe('focus lent to a popup option', () => {
  let popup: HTMLElement;
  let option: HTMLElement;
  let outside: HTMLElement;
  const blur = (to: Element | null) => ({ relatedTarget: to }) as unknown as FocusEvent;

  beforeEach(async () => {
    vi.useFakeTimers();
    await newSpecPage({
      components: [],
      html: `<div id="popup"><ul role="listbox"><li role="option" id="o" tabindex="-1">A</li><li id="heading">H</li></ul></div><button id="outside"></button>`,
    });
    popup = document.getElementById('popup')!;
    option = document.getElementById('o')!;
    outside = document.getElementById('outside')!;
  });
  afterEach(() => vi.useRealTimers());

  it('a blur to one of the popup’s options is a hand-over, and the next focus is its return', () => {
    const h = createOptionFocusHandOver(() => popup);
    expect(h.leaving(blur(option))).toBe(true);
    expect(h.returning()).toBe(true);
    // Only once.
    expect(h.returning()).toBe(false);
  });

  it('a blur anywhere else is the user leaving', () => {
    const h = createOptionFocusHandOver(() => popup);
    expect(h.leaving(blur(outside))).toBe(false);
    expect(h.leaving(blur(null))).toBe(false);
    // Inside the popup but not an option (a heading row, a footer button).
    expect(h.leaving(blur(document.getElementById('heading')))).toBe(false);
    expect(h.returning()).toBe(false);
  });

  it('an option of another list is not this popup’s', () => {
    const h = createOptionFocusHandOver(() => outside);
    expect(h.leaving(blur(option))).toBe(false);
    expect(createOptionFocusHandOver(() => null).leaving(blur(option))).toBe(false);
  });

  it('focus that does not come back within the task is not awaited: the next focus is an ordinary one', () => {
    const h = createOptionFocusHandOver(() => popup);
    expect(h.leaving(blur(option))).toBe(true);
    vi.runAllTimers();
    expect(h.returning()).toBe(false);
  });

  it('recent: true for a second after a hand-over came back, so the click that follows is known as a reader’s', () => {
    const h = createOptionFocusHandOver(() => popup);
    expect(h.recent()).toBe(false);
    h.leaving(blur(option));
    // Lent, not yet back.
    expect(h.recent()).toBe(false);
    h.returning();
    expect(h.recent()).toBe(true);
    vi.advanceTimersByTime(900);
    expect(h.recent()).toBe(true);
    vi.advanceTimersByTime(200);
    expect(h.recent()).toBe(false);
  });

  it('forget ends it early (the user went on by key); an ordinary focus never starts it', () => {
    const h = createOptionFocusHandOver(() => popup);
    h.leaving(blur(option));
    h.returning();
    h.forget();
    expect(h.recent()).toBe(false);
    h.leaving(blur(outside));
    h.returning();
    expect(h.recent()).toBe(false);
  });

  it('isHandOverEvent: the four native halves of a hand-over, and nothing else', () => {
    const field = outside; // any element stands for the field
    const ev = (target: Element | null, relatedTarget: Element | null) =>
      ({ target, relatedTarget }) as unknown as FocusEvent;
    // Out of the field to an option, and in on the option.
    expect(isHandOverEvent(ev(field, option), field, popup)).toBe(true);
    expect(isHandOverEvent(ev(option, field), field, popup)).toBe(true);
    // To or from anything else: an ordinary focus move.
    const heading = document.getElementById('heading');
    expect(isHandOverEvent(ev(field, null), field, popup)).toBe(false);
    expect(isHandOverEvent(ev(field, heading), field, popup)).toBe(false);
    expect(isHandOverEvent(ev(option, null), field, popup)).toBe(false);
    expect(isHandOverEvent(ev(heading, field), field, popup)).toBe(false);
    // Another list's option, or no field or popup yet.
    expect(isHandOverEvent(ev(field, option), field, field)).toBe(false);
    expect(isHandOverEvent(ev(field, option), null, popup)).toBe(false);
    expect(isHandOverEvent(ev(field, option), field, null)).toBe(false);
  });
});

describe('a field presented again after a reader’s pick', () => {
  let field: HTMLElement;
  let outside: HTMLElement;
  let active: Element | null;
  let left: ReturnType<typeof vi.fn<(e: FocusEvent) => void>>;
  let returned: ReturnType<typeof vi.fn<() => void>>;
  const blurEvent = { type: 'blur' } as unknown as FocusEvent;

  beforeEach(async () => {
    vi.useFakeTimers();
    await newSpecPage({
      components: [],
      html: `<input id="field" /><button id="outside"></button>`,
    });
    field = document.getElementById('field')!;
    outside = document.getElementById('outside')!;
    active = field;
    Object.defineProperty(document, 'activeElement', { configurable: true, get: () => active });
    // What the browser does: focus leaves to nothing, and comes back on `focus()`.
    field.blur = vi.fn(() => {
      active = document.body;
    });
    field.focus = vi.fn(() => {
      active = field;
    });
    left = vi.fn<(e: FocusEvent) => void>();
    returned = vi.fn<() => void>();
  });
  afterEach(() => vi.useRealTimers());

  const make = () => createRepresenter({ left, returned });
  const ev = (target: Element) => ({ target }) as unknown as Event;

  it('focus leaves the field now and returns REPRESENT_MS later', () => {
    const r = make();
    expect(r.active()).toBe(false);
    r.run(field);
    expect(field.blur).toHaveBeenCalledTimes(1);
    expect(r.active()).toBe(true);
    vi.advanceTimersByTime(REPRESENT_MS - 1);
    expect(field.focus).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(field.focus).toHaveBeenCalledTimes(1);
    expect(returned).toHaveBeenCalledTimes(1);
    expect(left).not.toHaveBeenCalled();
    expect(r.active()).toBe(false);
  });

  it('between the two, the owner’s blur and focus handlers are told to stand still', () => {
    const r = make();
    // Not running: an ordinary blur and focus.
    expect(r.leaving(blurEvent)).toBe(false);
    expect(r.returning()).toBe(false);
    expect(r.owns(ev(field))).toBe(false);
    r.run(field);
    expect(r.leaving(blurEvent)).toBe(true);
    expect(r.owns(ev(field))).toBe(true);
    // Another element's focus events are not this move's.
    expect(r.owns(ev(outside))).toBe(false);
    // The return itself is still the representer's: the owner asks from inside `focus()`.
    let asked = false;
    (field.focus as ReturnType<typeof vi.fn>).mockImplementation(() => {
      active = field;
      asked = r.returning();
    });
    vi.advanceTimersByTime(REPRESENT_MS);
    expect(asked).toBe(true);
    expect(r.returning()).toBe(false);
  });

  it('focus that went elsewhere stays there, and the kept blur is handled as the leave it was', () => {
    const r = make();
    const seen: (Element | null)[] = [];
    field.addEventListener('focusout', (e) =>
      seen.push((e as FocusEvent).relatedTarget as Element | null),
    );
    r.run(field);
    r.leaving(blurEvent);
    active = outside;
    vi.advanceTimersByTime(REPRESENT_MS);
    expect(field.focus).not.toHaveBeenCalled();
    expect(returned).not.toHaveBeenCalled();
    // A native-shaped `focusout` for whoever listens above, then the owner's own handling.
    expect(seen).toEqual([outside]);
    expect(left).toHaveBeenCalledWith(blurEvent);
    expect(r.active()).toBe(false);
  });

  it('elsewhere with no blur kept (the owner never saw one): nothing is reported', () => {
    const r = make();
    r.run(field);
    active = outside;
    vi.advanceTimersByTime(REPRESENT_MS);
    expect(left).not.toHaveBeenCalled();
    expect(field.focus).not.toHaveBeenCalled();
  });

  it('the user back on the field before the return: never left, nothing more happens', () => {
    const r = make();
    r.run(field);
    r.leaving(blurEvent);
    // The user's own focus: the owner's focus handler asks, and the kept blur is dropped.
    active = field;
    expect(r.returning()).toBe(true);
    vi.advanceTimersByTime(REPRESENT_MS);
    expect(field.focus).not.toHaveBeenCalled();
    expect(left).not.toHaveBeenCalled();
    expect(returned).not.toHaveBeenCalled();
  });

  it('cancel: no return follows', () => {
    const r = make();
    r.run(field);
    r.cancel();
    expect(r.active()).toBe(false);
    vi.runAllTimers();
    expect(field.focus).not.toHaveBeenCalled();
    expect(returned).not.toHaveBeenCalled();
  });

  it('a field removed from the page meanwhile is not focused', () => {
    const r = make();
    r.run(field);
    field.remove();
    vi.advanceTimersByTime(REPRESENT_MS);
    expect(field.focus).not.toHaveBeenCalled();
  });

  it('run again before the return: one return, from the second run', () => {
    const r = make();
    r.run(field);
    vi.advanceTimersByTime(100);
    r.run(field);
    vi.advanceTimersByTime(REPRESENT_MS - 1);
    expect(field.focus).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(field.focus).toHaveBeenCalledTimes(1);
  });
});
