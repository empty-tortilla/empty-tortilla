import { newSpecPage } from '@stencil/core/testing';
import { vi } from 'vitest';
import {
  GENERIC_INVALID_MESSAGE,
  adoptHostAria,
  booleanAttribute,
  commitChange,
  controlState,
  describedBy,
  formControl,
  hasHelper,
  joinIds,
  nativeValidity,
  requestFormSubmit,
  syncValidity,
  watchHostWrites,
} from './form-control';

async function doc(): Promise<Document> {
  return (await newSpecPage({ components: [], html: '<div></div>' })).doc;
}

describe('describedBy', () => {
  it('joins helper, error and extra ids in that order', () => {
    expect(describedBy('f', { helper: true, error: true, extra: 'x y' })).toBe(
      'f-helper f-error x y',
    );
  });

  it('omits parts that are not present', () => {
    expect(describedBy('f', { helper: true })).toBe('f-helper');
    expect(describedBy('f', { error: true })).toBe('f-error');
  });

  it('returns undefined rather than an empty string', () => {
    expect(describedBy('f', {})).toBeUndefined();
  });
});

describe('controlState', () => {
  it('ranks disabled over everything', () => {
    expect(controlState({ disabled: true, readonly: true, invalid: true, focused: true })).toBe(
      'disabled',
    );
  });

  it('ranks readonly over invalid and invalid over focused', () => {
    expect(controlState({ readonly: true, invalid: true, focused: true })).toBe('readonly');
    expect(controlState({ invalid: true, focused: true })).toBe('invalid');
    expect(controlState({ focused: true })).toBe('focused');
  });

  it('returns the fallback when no flag is set', () => {
    expect(controlState({})).toBe('default');
    expect(controlState({}, 'checked')).toBe('checked');
  });
});

describe('syncValidity', () => {
  it('sets a custom error with the given message when invalid', () => {
    const internals = { setValidity: vi.fn() } as unknown as ElementInternals;
    syncValidity(internals, true, 'Required');
    expect(internals.setValidity).toHaveBeenCalledWith({ customError: true }, 'Required');
  });

  it('falls back to a default message and clears when valid', () => {
    const internals = { setValidity: vi.fn() } as unknown as ElementInternals;
    syncValidity(internals, true);
    expect(internals.setValidity).toHaveBeenCalledWith(
      { customError: true },
      'This field is invalid',
    );
    syncValidity(internals, false);
    expect(internals.setValidity).toHaveBeenLastCalledWith({});
  });

  it('is a no-op without internals', () => {
    expect(() => syncValidity(undefined, true)).not.toThrow();
  });

  it('reports against a connected anchor so a blocked submit can focus it', async () => {
    const document = await doc();
    const internals = { setValidity: vi.fn() } as unknown as ElementInternals;
    const anchor = document.createElement('input');
    document.body.appendChild(anchor);
    syncValidity(internals, true, 'Required', { valueMissing: true }, anchor);
    expect(internals.setValidity).toHaveBeenCalledWith({ valueMissing: true }, 'Required', anchor);
    anchor.remove();
  });

  it('keeps the two-argument call without an anchor, or with a detached one', async () => {
    const document = await doc();
    const internals = { setValidity: vi.fn() } as unknown as ElementInternals;
    syncValidity(internals, true, 'Required', undefined, null);
    expect(internals.setValidity).toHaveBeenLastCalledWith({ customError: true }, 'Required');
    syncValidity(internals, true, 'Required', undefined, document.createElement('input'));
    expect(internals.setValidity).toHaveBeenLastCalledWith({ customError: true }, 'Required');
  });

  it('falls back to the host when the platform rejects the anchor', async () => {
    const document = await doc();
    const setValidity = vi.fn((...args: unknown[]) => {
      if (args.length === 3) throw new DOMException('not a descendant', 'NotFoundError');
    });
    const internals = { setValidity } as unknown as ElementInternals;
    const anchor = document.createElement('input');
    document.body.appendChild(anchor);
    syncValidity(internals, true, 'Bad', undefined, anchor);
    expect(setValidity).toHaveBeenLastCalledWith({ customError: true }, 'Bad');
    anchor.remove();
  });
});

describe('hasHelper', () => {
  it('is true for the helperText prop or a filled helper slot, false otherwise', async () => {
    const document = await doc();
    const host = document.createElement('div');
    expect(hasHelper(host)).toBe(false);
    expect(hasHelper(host, 'Hint')).toBe(true);
    const span = document.createElement('span');
    span.setAttribute('slot', 'helper');
    host.appendChild(span);
    expect(hasHelper(host)).toBe(true);
  });
});

/** A fake ElementInternals that records what the control told it. */
function fakeInternals(extra: Record<string, unknown> = {}) {
  return {
    setFormValue: vi.fn(),
    setValidity: vi.fn(),
    checkValidity: vi.fn(() => true),
    reportValidity: vi.fn(() => false),
    validity: { valid: true },
    validationMessage: 'msg',
    willValidate: true,
    form: null,
    labels: [] as unknown as NodeListOf<HTMLLabelElement>,
    ...extra,
  };
}

async function hostWith(internals: ReturnType<typeof fakeInternals>) {
  const document = await doc();
  const host = document.createElement('x-control') as HTMLElement & Record<string, any>;
  host.attachInternals = () => internals as unknown as ElementInternals;
  document.body.appendChild(host);
  return { document, host };
}

/**
 * A host whose own accessors work: mock-doc elements are proxies that read an own getter as
 * `undefined`, so the validity API is checked on a plain element-like object.
 */
class FakeHost extends EventTarget {
  private attrs = new Map<string, string>();
  constructor(private internals: unknown) {
    super();
  }
  attachInternals() {
    return this.internals;
  }
  getAttribute(n: string) {
    return this.attrs.get(n) ?? null;
  }
  setAttribute(n: string, v: string) {
    this.attrs.set(n, String(v));
  }
  removeAttribute(n: string) {
    this.attrs.delete(n);
  }
  hasAttribute(n: string) {
    return this.attrs.has(n);
  }
  closest() {
    return null;
  }
}

const entriesOf = (fd: FormData | null) => (fd ? [...fd.entries()] : null);

describe('formControl', () => {
  it('submits FormData keyed by the name, one entry per item, and nothing for empty', async () => {
    const internals = fakeInternals();
    const { host } = await hostWith(internals);
    let value: unknown = 'a';
    let name: string | undefined = 'n';
    const fc = formControl({ name: () => name, value: () => value as never, anchor: () => null });
    fc.connect(host);
    expect(entriesOf(internals.setFormValue.mock.calls.at(-1)![0])).toEqual([['n', 'a']]);
    expect(internals.setFormValue.mock.calls.at(-1)![1]).toBe('["a"]');
    value = ['x', 'y'];
    fc.sync();
    expect(entriesOf(internals.setFormValue.mock.calls.at(-1)![0])).toEqual([
      ['n', 'x'],
      ['n', 'y'],
    ]);
    for (const empty of [null, undefined, []]) {
      value = empty;
      fc.sync();
      expect(internals.setFormValue.mock.calls.at(-1)![0]).toBeNull();
    }
    value = 'z';
    name = undefined;
    fc.sync();
    expect(internals.setFormValue.mock.calls.at(-1)![0]).toBeNull();
  });

  it('skips an unchanged value, and submits nothing while disabled', async () => {
    const internals = fakeInternals();
    const { host } = await hostWith(internals);
    let disabled = false;
    const fc = formControl({
      name: () => 'n',
      value: () => 'v',
      anchor: () => null,
      disabled: () => disabled,
    });
    fc.connect(host);
    const calls = internals.setFormValue.mock.calls.length;
    fc.sync();
    expect(internals.setFormValue.mock.calls.length).toBe(calls);
    disabled = true;
    fc.sync();
    expect(internals.setFormValue.mock.calls.at(-1)![0]).toBeNull();
  });

  it('reports the control’s own validity against the anchor; read-only and disabled are exempt', async () => {
    const internals = fakeInternals();
    const { document, host } = await hostWith(internals);
    const anchor = document.createElement('input');
    host.appendChild(anchor);
    let readonly = false;
    const fc = formControl({
      name: () => 'n',
      value: () => '',
      anchor: () => anchor,
      validity: () => ({ flags: { valueMissing: true }, message: 'Fill it' }),
      readonly: () => readonly,
    });
    fc.connect(host);
    expect(internals.setValidity).toHaveBeenLastCalledWith(
      { valueMissing: true },
      'Fill it',
      anchor,
    );
    readonly = true;
    fc.sync();
    expect(internals.setValidity).toHaveBeenLastCalledWith({});
  });

  it('gives the host the native validity API, with setCustomValidity layered on top', async () => {
    const internals = fakeInternals();
    const host = new FakeHost(internals) as unknown as HTMLElement & Record<string, any>;
    const fc = formControl({ name: () => 'n', value: () => '', anchor: () => null });
    fc.connect(host);
    expect(host.validationMessage).toBe('msg');
    expect(host.willValidate).toBe(true);
    expect(host.checkValidity()).toBe(true);
    expect(host.reportValidity()).toBe(false);
    host.setCustomValidity('Taken');
    expect(internals.setValidity).toHaveBeenLastCalledWith({ customError: true }, 'Taken');
    host.setCustomValidity('');
    expect(internals.setValidity).toHaveBeenLastCalledWith({});
    // `form` reads the owner; writing it (a framework setting a property) writes the attribute.
    expect(host.form).toBeNull();
    host.form = 'other';
    expect(host.getAttribute('form')).toBe('other');
    host.form = null;
    expect(host.hasAttribute('form')).toBe(false);
  });

  it('attaches internals once per host, across a move and a second controller', async () => {
    const internals = fakeInternals();
    const { document, host } = await hostWith(internals);
    const attach = vi.fn(() => internals as unknown as ElementInternals);
    host.attachInternals = attach;
    const fc = formControl({ name: () => 'n', value: () => '', anchor: () => null });
    fc.connect(host);
    fc.disconnect();
    document.body.appendChild(host);
    fc.connect(host);
    formControl({ name: () => 'n', value: () => '', anchor: () => null }).connect(host);
    expect(attach).toHaveBeenCalledTimes(1);
    expect(fc.internals).toBe(internals);
  });

  it('forwards a label click on the host to the anchor, while connected', async () => {
    const internals = fakeInternals();
    const { document, host } = await hostWith(internals);
    const anchor = document.createElement('button');
    host.appendChild(anchor);
    const focus = vi.spyOn(anchor, 'focus');
    const click = vi.spyOn(anchor, 'click');
    const fc = formControl({
      name: () => 'n',
      value: () => '',
      anchor: () => anchor,
      labelClick: 'click',
    });
    fc.connect(host);
    host.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(click).toHaveBeenCalledTimes(1);
    expect(focus).toHaveBeenCalledTimes(1);
    // A click inside the control is its own, not a label's.
    anchor.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(focus).toHaveBeenCalledTimes(1);
    fc.disconnect();
    host.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(focus).toHaveBeenCalledTimes(1);
  });

  it('labelIds: the labels pointing at the host, each given an id', async () => {
    const document = await doc();
    document.body.innerHTML = '<label for="h">One</label><label id="two" for="h">Two</label>';
    const host = document.createElement('x-control');
    host.id = 'h';
    document.body.appendChild(host);
    const fc = formControl({ name: () => 'n', value: () => '', anchor: () => null });
    fc.connect(host);
    const ids = fc.labelIds()!.split(' ');
    expect(ids).toHaveLength(2);
    expect(ids[1]).toBe('two');
    expect(document.getElementById(ids[0])!.textContent).toBe('One');
    host.id = 'none';
    expect(fc.labelIds()).toBeUndefined();
  });

  it('restore parses the saved state into entries', async () => {
    const restore = vi.fn();
    const fc = formControl({ name: () => 'n', value: () => '', anchor: () => null, restore });
    fc.restore('["a","b"]');
    expect(restore).toHaveBeenLastCalledWith(['a', 'b']);
    fc.restore('plain');
    expect(restore).toHaveBeenLastCalledWith(['plain']);
    fc.restore('42');
    expect(restore).toHaveBeenLastCalledWith(['42']);
    fc.restore(null);
    expect(restore).toHaveBeenLastCalledWith([]);
    const fd = new FormData();
    fd.append('n', 'x');
    fc.restore(fd);
    expect(restore).toHaveBeenLastCalledWith(['x']);
  });

  describe('submitOnEnter', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    const setup = async () => {
      const document = await doc();
      const form = document.createElement('form') as HTMLFormElement;
      const requestSubmit = vi.fn();
      (form as any).requestSubmit = requestSubmit;
      const host = document.createElement('x-control');
      form.appendChild(host);
      document.body.appendChild(form);
      const fc = formControl({ name: () => 'n', value: () => '', anchor: () => null });
      fc.connect(host);
      return { fc, requestSubmit };
    };
    const key = (k: string, init: KeyboardEventInit = {}) =>
      new KeyboardEvent('keydown', { key: k, cancelable: true, ...init });

    it('emits after the dispatch, then submits the form', async () => {
      const { fc, requestSubmit } = await setup();
      const emit = vi.fn(() => new Event('x', { cancelable: true }));
      fc.submitOnEnter(key('Enter'), emit);
      expect(emit).not.toHaveBeenCalled();
      vi.runAllTimers();
      expect(emit).toHaveBeenCalledTimes(1);
      expect(requestSubmit).toHaveBeenCalledTimes(1);
    });

    it('does nothing for another key, while composing, or when the keydown was prevented', async () => {
      const { fc, requestSubmit } = await setup();
      const emit = vi.fn(() => new Event('x'));
      fc.submitOnEnter(key('a'), emit);
      fc.submitOnEnter(key('Enter', { isComposing: true }), emit);
      const prevented = key('Enter');
      fc.submitOnEnter(prevented, emit);
      prevented.preventDefault();
      vi.runAllTimers();
      expect(emit).not.toHaveBeenCalled();
      expect(requestSubmit).not.toHaveBeenCalled();
    });

    it('a prevented Submit event keeps the form from submitting', async () => {
      const { fc, requestSubmit } = await setup();
      fc.submitOnEnter(key('Enter'), () => {
        const e = new Event('x', { cancelable: true });
        e.preventDefault();
        return e;
      });
      vi.runAllTimers();
      expect(requestSubmit).not.toHaveBeenCalled();
    });
  });
});

describe('requestFormSubmit', () => {
  // Plain stand-ins: only `elements` (tag, type, disabled) and `requestSubmit` are read.
  const control = (tagName: string, type: string, disabled = false) => ({
    tagName,
    type,
    disabled,
  });
  const form = (...elements: unknown[]) =>
    ({ elements, requestSubmit: vi.fn() }) as unknown as HTMLFormElement & {
      requestSubmit: ReturnType<typeof vi.fn>;
    };

  it('submits through the default button, and not at all when it is disabled', () => {
    const go = control('BUTTON', 'submit');
    const f = form(
      control('BUTTON', 'button'),
      control('INPUT', 'text'),
      go,
      control('INPUT', 'submit'),
    );
    requestFormSubmit(f);
    expect(f.requestSubmit).toHaveBeenCalledWith(go);
    go.disabled = true;
    requestFormSubmit(f);
    expect(f.requestSubmit).toHaveBeenCalledTimes(1);
  });

  it('takes an image input as a submit button', () => {
    const image = control('INPUT', 'image');
    const f = form(image);
    requestFormSubmit(f);
    expect(f.requestSubmit).toHaveBeenCalledWith(image);
  });

  it('submits without a submitter when there is no submit button, and ignores no form', () => {
    const f = form(control('INPUT', 'text'));
    requestFormSubmit(f);
    expect(f.requestSubmit).toHaveBeenCalledWith();
    expect(() => requestFormSubmit(null)).not.toThrow();
  });
});

describe('nativeValidity', () => {
  it('mirrors the failing flags and the browser message, or a replacement', () => {
    const el = {
      validity: { valid: false, valueMissing: true, typeMismatch: false },
      validationMessage: 'Please fill out this field.',
    } as unknown as HTMLInputElement;
    expect(nativeValidity(el)).toEqual({
      flags: { valueMissing: true },
      message: 'Please fill out this field.',
    });
    expect(nativeValidity(el, { valueMissing: 'Votre nom' })).toEqual({
      flags: { valueMissing: true },
      message: 'Votre nom',
    });
    expect(nativeValidity(el, { valueMissing: '' })!.message).toBe('Please fill out this field.');
  });

  it('is undefined when valid, missing, or failing only a custom error', () => {
    expect(nativeValidity({ validity: { valid: true } } as unknown as HTMLInputElement)).toBe(
      undefined,
    );
    expect(nativeValidity(null)).toBeUndefined();
    expect(
      nativeValidity({
        validity: { valid: false, customError: true },
      } as unknown as HTMLInputElement),
    ).toBeUndefined();
  });
});

describe('commitChange', () => {
  const emitter = (prevent: boolean) => ({
    emit: vi.fn((detail: unknown) => {
      const e = new CustomEvent('c', { detail, cancelable: true });
      if (prevent) e.preventDefault();
      return e;
    }),
  });

  it('writes the new value before emitting it, and keeps it', () => {
    const writes: number[] = [];
    const em = emitter(false);
    expect(commitChange(em as never, 2, 1, (v: number) => writes.push(v))).toBe(true);
    expect(writes).toEqual([2]);
    expect(em.emit).toHaveBeenCalledWith(2);
  });

  it('writes the previous value back when the event is prevented', () => {
    const writes: number[] = [];
    expect(commitChange(emitter(true) as never, 2, 1, (v: number) => writes.push(v))).toBe(false);
    expect(writes).toEqual([2, 1]);
  });

  it('syncs the form value after the final write, kept or prevented', () => {
    for (const prevent of [false, true]) {
      const order: string[] = [];
      commitChange(
        emitter(prevent) as never,
        2,
        1,
        (v: number) => order.push(`write ${v}`),
        () => order.push('sync'),
      );
      expect(order).toEqual(prevent ? ['write 2', 'write 1', 'sync'] : ['write 2', 'sync']);
    }
  });
});

describe('watchHostWrites', () => {
  class Base {
    stored = 'a';
    get value() {
      return this.stored;
    }
    set value(v: string) {
      this.stored = v;
    }
  }

  it('calls back on every outside write, the same value included', () => {
    const host = new Base() as unknown as HTMLElement & { value: string };
    const seen: string[] = [];
    watchHostWrites(host, ['value'], (p) => seen.push(`${p}=${host.value}`));
    host.value = 'a';
    host.value = 'b';
    expect(seen).toEqual(['value=a', 'value=b']);
    expect(host.value).toBe('b');
  });

  it('installs once per prop; a second call replaces the callback', () => {
    const host = new Base() as unknown as HTMLElement & { value: string };
    const first = vi.fn();
    const second = vi.fn();
    watchHostWrites(host, ['value'], first);
    watchHostWrites(host, ['value'], second);
    host.value = 'x';
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('ignores a prop with no accessor, and carries a value written before it installed', () => {
    const host = new Base() as unknown as HTMLElement & { value: string; plain?: number };
    Object.defineProperty(host, 'value', { value: 'early', writable: true, configurable: true });
    const cb = vi.fn();
    watchHostWrites(host, ['value', 'plain'], cb);
    expect(host.value).toBe('early');
    expect((host as unknown as Base).stored).toBe('early');
  });
});

describe('adoptHostAria', () => {
  it('moves the host attributes into the props and off the host', async () => {
    const document = await doc();
    const host = document.createElement('x-control');
    host.setAttribute('aria-label', 'Search');
    host.setAttribute('aria-labelledby', 'h1');
    expect(adoptHostAria(host, {})).toEqual({ ariaLabel: 'Search', ariaLabelledby: 'h1' });
    expect(host.hasAttribute('aria-label')).toBe(false);
    expect(host.hasAttribute('aria-labelledby')).toBe(false);
  });

  it('keeps a prop over the attribute, and returns nothing for neither', async () => {
    const document = await doc();
    const host = document.createElement('x-control');
    host.setAttribute('aria-label', 'Attr');
    expect(adoptHostAria(host, { ariaLabel: 'Prop' })).toEqual({ ariaLabel: 'Prop' });
    expect(adoptHostAria(document.createElement('x-control'), {})).toEqual({});
  });
});

describe('joinIds', () => {
  it('joins id lists, dropping empty parts', () => {
    expect(joinIds('a b', undefined, '', ' c ', false)).toBe('a b c');
    expect(joinIds(undefined, null)).toBeUndefined();
  });
});

describe('booleanAttribute', () => {
  it('is off for an absent attribute and for "false", on for any other value', () => {
    expect(booleanAttribute(null)).toBe(false);
    expect(booleanAttribute('false')).toBe(false);
    expect(booleanAttribute('')).toBe(true);
    expect(booleanAttribute('true')).toBe(true);
    expect(booleanAttribute('off')).toBe(true);
  });
});

describe('GENERIC_INVALID_MESSAGE', () => {
  it('is the fallback syncValidity reports', () => {
    const internals = { setValidity: vi.fn() } as unknown as ElementInternals;
    syncValidity(internals, true);
    expect(internals.setValidity).toHaveBeenCalledWith(
      { customError: true },
      GENERIC_INVALID_MESSAGE,
    );
  });
});
