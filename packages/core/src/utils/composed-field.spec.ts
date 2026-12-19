import { detachFromForm, relaySubmit, textValidity } from './composed-field';

/** A composed native control as far as `textValidity` reads it. */
function control(validity: Partial<ValidityState>, validationMessage = ''): HTMLInputElement {
  const valid = !Object.values(validity).some(Boolean);
  return { validity: { valid, ...validity }, validationMessage } as unknown as HTMLInputElement;
}

describe('detachFromForm', () => {
  it('gives the inner host form="" so no form owns it', () => {
    const attrs = new Map<string, string>();
    const el = {
      getAttribute: (n: string) => attrs.get(n) ?? null,
      setAttribute: vi.fn((n: string, v: string) => void attrs.set(n, v)),
    };
    detachFromForm(el);
    expect(attrs.get('form')).toBe('');
    // already detached: no second write (the host observes its attributes)
    detachFromForm(el);
    expect(el.setAttribute).toHaveBeenCalledTimes(1);
  });

  it('accepts a missing element', () => {
    expect(() => detachFromForm(null)).not.toThrow();
    expect(() => detachFromForm(undefined)).not.toThrow();
  });
});

describe('textValidity', () => {
  it('reports invalid first, with the error text', () => {
    expect(
      textValidity({
        control: control({ typeMismatch: true }),
        value: '',
        invalid: true,
        errorText: 'Wrong',
        required: true,
        tooLong: 'Too long',
      }),
    ).toEqual({ flags: { customError: true }, message: 'Wrong' });
  });

  it('then a soft limit', () => {
    expect(textValidity({ control: control({}), value: 'abc', tooLong: 'Over 2' })).toEqual({
      flags: { tooLong: true },
      message: 'Over 2',
    });
  });

  it('then required with an empty value, preferring the required message', () => {
    expect(
      textValidity({ control: control({}), value: '', required: true, requiredMessage: 'Fill' }),
    ).toEqual({ flags: { valueMissing: true }, message: 'Fill' });
  });

  it('falls back to the control’s own message for valueMissing, then to none', () => {
    expect(
      textValidity({
        control: control({ valueMissing: true }, 'Please fill in this field.'),
        value: null,
        required: true,
      }),
    ).toEqual({ flags: { valueMissing: true }, message: 'Please fill in this field.' });
    expect(textValidity({ control: control({}), value: '', required: true })).toEqual({
      flags: { valueMissing: true },
      message: undefined,
    });
    expect(textValidity({ control: null, value: undefined, required: true })).toEqual({
      flags: { valueMissing: true },
      message: undefined,
    });
  });

  it('a required field with a value goes on to the native checks', () => {
    expect(
      textValidity({
        control: control({ patternMismatch: true }, 'Match the format.'),
        value: 'x',
        required: true,
      }),
    ).toEqual({ flags: { patternMismatch: true }, message: 'Match the format.' });
  });

  it('is valid when nothing fails', () => {
    expect(textValidity({ control: control({}), value: 'ok', required: true })).toBeUndefined();
    expect(textValidity({ control: undefined, value: '' })).toBeUndefined();
  });
});

describe('relaySubmit', () => {
  function form() {
    const requestSubmit = vi.fn();
    return { requestSubmit, elements: [] } as unknown as HTMLFormElement & {
      requestSubmit: ReturnType<typeof vi.fn>;
    };
  }

  it('stops the inner event, emits the outer one and submits the form', () => {
    const inner = new Event('innerSubmit', { bubbles: true });
    const stop = vi.spyOn(inner, 'stopPropagation');
    const f = form();
    const emit = vi.fn(() => new Event('outerSubmit', { cancelable: true }));
    relaySubmit(inner, emit, () => f);
    expect(stop).toHaveBeenCalled();
    expect(emit).toHaveBeenCalledTimes(1);
    expect(f.requestSubmit).toHaveBeenCalledTimes(1);
  });

  it('does not submit when the outer Submit was prevented', () => {
    const f = form();
    const outer = new Event('outerSubmit', { cancelable: true });
    outer.preventDefault();
    relaySubmit(
      new Event('innerSubmit'),
      () => outer,
      () => f,
    );
    expect(f.requestSubmit).not.toHaveBeenCalled();
  });

  it('submits when the emitter returns nothing, and is quiet without a form', () => {
    const f = form();
    relaySubmit(
      new Event('innerSubmit'),
      () => undefined,
      () => f,
    );
    expect(f.requestSubmit).toHaveBeenCalledTimes(1);
    expect(() =>
      relaySubmit(
        new Event('innerSubmit'),
        () => undefined,
        () => null,
      ),
    ).not.toThrow();
  });
});
