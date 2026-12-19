import { vi } from 'vitest';
import { newSpecPage, SpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaKnob } from './knob';
import { EmptyTortillaLabel } from '../label/label';

async function mount(attrs = ''): Promise<SpecPage> {
  return newSpecPage({
    components: [EmptyTortillaKnob, EmptyTortillaLabel],
    html: `<empty-tortilla-knob label="Volume" ${attrs}></empty-tortilla-knob>`,
  });
}
const dial = (page: SpecPage) => page.root!.querySelector<HTMLElement>('[data-part="dial"]')!;
const outer = (page: SpecPage) =>
  page.root!.querySelector<HTMLElement>('[data-empty-tortilla-component-name="knob"]')!;
const key = (page: SpecPage, k: string) =>
  dial(page).dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));

describe('empty-tortilla-knob', () => {
  it('renders a role="slider" dial with the value model and the angle custom property', async () => {
    const page = await mount('value="25"');
    const d = dial(page);
    expect(d.getAttribute('role')).toBe('slider');
    expect(d.getAttribute('tabindex')).toBe('0');
    expect(d.getAttribute('aria-valuemin')).toBe('0');
    expect(d.getAttribute('aria-valuemax')).toBe('100');
    expect(d.getAttribute('aria-valuenow')).toBe('25');
    expect(d.getAttribute('aria-valuetext')).toBe('25');
    // Named by the visible label element (B10: a slotted label must name it too).
    const labelEl = page.root!.querySelector(`[id="${d.getAttribute('aria-labelledby')}"]`)!;
    expect(labelEl.textContent).toBe('Volume');
    expect(d.getAttribute('data-percent')).toBe('25');
    // −135° + 270° × 25% = −67.5°
    expect(d.style.getPropertyValue('--empty-tortilla-knob-angle')).toBe('-67.5deg');
    expect(outer(page).getAttribute('data-state')).toBe('default');
  });

  it('startAngle and sweep set the arc; valueText shapes the spoken value and the output', async () => {
    const page = await mount(
      'value="50" start-angle="-90" sweep="180" show-output value-text="{value} % ({percent})"',
    );
    expect(dial(page).style.getPropertyValue('--empty-tortilla-knob-angle')).toBe('0deg');
    expect(dial(page).getAttribute('aria-valuetext')).toBe('50 % (50)');
    expect(page.root!.querySelector('[data-part="output"]')!.textContent).toBe('50 % (50)');
  });

  it('arrow keys step, Page keys step by ten, Home and End go to the ends, each committing', async () => {
    const page = await mount('value="50" step="2"');
    const input = vi.fn();
    const change = vi.fn();
    page.root!.addEventListener('emptyTortillaKnobInput', input);
    page.root!.addEventListener('emptyTortillaKnobChange', change);
    key(page, 'ArrowUp');
    await page.waitForChanges();
    expect(dial(page).getAttribute('aria-valuenow')).toBe('52');
    key(page, 'ArrowLeft');
    key(page, 'PageUp');
    await page.waitForChanges();
    expect(dial(page).getAttribute('aria-valuenow')).toBe('70');
    key(page, 'End');
    await page.waitForChanges();
    expect(dial(page).getAttribute('aria-valuenow')).toBe('100');
    key(page, 'Home');
    await page.waitForChanges();
    expect(dial(page).getAttribute('aria-valuenow')).toBe('0');
    expect(input).toHaveBeenCalledTimes(5);
    expect(change).toHaveBeenCalledTimes(5);
    expect(change.mock.calls.at(-1)![0].detail).toBe(0);
  });

  it('snaps to the step and its precision', async () => {
    const page = await mount('min="0" max="1" step="0.1" value="0.2"');
    key(page, 'ArrowUp');
    await page.waitForChanges();
    expect(dial(page).getAttribute('aria-valuenow')).toBe('0.3');
  });

  it('a controlled value change moves the dial; disabled and readonly refuse the keys', async () => {
    const page = await mount('value="10"');
    (page.root as any).value = 80;
    await page.waitForChanges();
    expect(dial(page).getAttribute('aria-valuenow')).toBe('80');
    const ro = await mount('value="10" readonly');
    key(ro, 'ArrowUp');
    await ro.waitForChanges();
    expect(dial(ro).getAttribute('aria-valuenow')).toBe('10');
    expect(dial(ro).getAttribute('aria-readonly')).toBe('true');
    const dis = await mount('value="10" disabled');
    key(dis, 'ArrowUp');
    await dis.waitForChanges();
    expect(dial(dis).getAttribute('aria-valuenow')).toBe('10');
    expect(dial(dis).getAttribute('tabindex')).toBe('-1');
    expect(outer(dis).getAttribute('data-state')).toBe('disabled');
  });

  it('form reset returns to the default value and reports it', async () => {
    const page = await mount('default-value="30"');
    const change = vi.fn();
    page.root!.addEventListener('emptyTortillaKnobChange', change);
    key(page, 'End');
    await page.waitForChanges();
    expect(dial(page).getAttribute('aria-valuenow')).toBe('100');
    (page.rootInstance as any).formResetCallback();
    await page.waitForChanges();
    expect(dial(page).getAttribute('aria-valuenow')).toBe('30');
    expect(change.mock.calls.at(-1)![0].detail).toBe(30);
  });

  it('applies class props', async () => {
    const page = await mount(
      'show-output outer-class="o" header-class="h" dial-class="d" track-class="t" indicator-class="i" output-class="out" label-class="l"',
    );
    expect(outer(page).classList.contains('o')).toBe(true);
    expect(page.root!.querySelector('[data-part="header"]')!.classList.contains('h')).toBe(true);
    expect(dial(page).classList.contains('d')).toBe(true);
    expect(page.root!.querySelector('[data-part="track"]')!.classList.contains('t')).toBe(true);
    expect(page.root!.querySelector('[data-part="indicator"]')!.classList.contains('i')).toBe(true);
    expect(page.root!.querySelector('[data-part="output"]')!.classList.contains('out')).toBe(true);
    expect(
      page
        .root!.querySelector('[data-empty-tortilla-component-name="label"]')!
        .classList.contains('l'),
    ).toBe(true);
  });

  it('passes axe', async () => {
    const page = await mount('value="25" show-output');
    expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
  });

  const norm = (t: string | null | undefined) => (t ?? '').replace(/\s/g, ' ');
  it('formats the value and percent for the locale', async () => {
    const page = await mount(
      'value="12.5" step="0.5" locale="de-DE" value-text="{value} ({percent} %)"',
    );
    expect(norm(dial(page).getAttribute('aria-valuetext'))).toBe('12,5 (13 %)');
  });
});

describe('empty-tortilla-knob — B10 audit fixes', () => {
  const press = (page: SpecPage, k: string, init: KeyboardEventInit = {}) => {
    const ev = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init });
    dial(page).dispatchEvent(ev);
    return ev;
  };

  it('a slotted label names the dial (aria-labelledby); ariaLabel names it directly', async () => {
    const slotted = await newSpecPage({
      components: [EmptyTortillaKnob, EmptyTortillaLabel],
      html: `<empty-tortilla-knob value="20"><span slot="label">Volume</span></empty-tortilla-knob>`,
    });
    const d = dial(slotted);
    expect(d.hasAttribute('aria-label')).toBe(false);
    const ref = d.getAttribute('aria-labelledby')!;
    expect(ref).toBeTruthy();
    expect(slotted.root!.querySelector(`[id="${ref}"]`)!.textContent!.trim()).toBe('Volume');
    expect(await axe(`<main>${slotted.root!.outerHTML}</main>`)).toHaveNoViolations();

    const named = await mount('aria-label="Gain"');
    expect(dial(named).getAttribute('aria-label')).toBe('Gain');
    expect(dial(named).hasAttribute('aria-labelledby')).toBe(false);
  });

  it('a non-primary button (a right-click) changes nothing', async () => {
    // mock-doc measures nothing, so a press reads as straight down: the dead zone, which a
    // primary press from 50 resolves to an end — a change a right-click must not make.
    const page = await mount('value="50"');
    const input = vi.fn();
    const change = vi.fn();
    page.root!.addEventListener('emptyTortillaKnobInput', input);
    page.root!.addEventListener('emptyTortillaKnobChange', change);
    dial(page).dispatchEvent(
      new MouseEvent('pointerdown', { bubbles: true, cancelable: true, button: 2 }),
    );
    await page.waitForChanges();
    expect(input).not.toHaveBeenCalled();
    expect(change).not.toHaveBeenCalled();
    expect(dial(page).getAttribute('aria-valuenow')).toBe('50');
    dial(page).dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    await page.waitForChanges();
    expect(input).toHaveBeenCalledTimes(1);
  });

  it('a key that moves nothing commits nothing', async () => {
    const page = await mount('value="100"');
    const change = vi.fn();
    page.root!.addEventListener('emptyTortillaKnobChange', change);
    press(page, 'ArrowUp');
    press(page, 'End');
    await page.waitForChanges();
    expect(change).not.toHaveBeenCalled();
  });

  it('Shift+Arrow and Page keys move one largeStep (ten steps unless set)', async () => {
    const page = await mount('value="50" step="2"');
    press(page, 'ArrowUp', { shiftKey: true });
    await page.waitForChanges();
    expect(dial(page).getAttribute('aria-valuenow')).toBe('70');
    (page.root as any).largeStep = 6;
    await page.waitForChanges();
    press(page, 'PageDown');
    await page.waitForChanges();
    expect(dial(page).getAttribute('aria-valuenow')).toBe('64');
  });

  it('leaves Alt/Ctrl/Meta combinations to the browser', async () => {
    const page = await mount('value="50"');
    const input = vi.fn();
    page.root!.addEventListener('emptyTortillaKnobInput', input);
    expect(press(page, 'ArrowLeft', { altKey: true }).defaultPrevented).toBe(false);
    expect(press(page, 'Home', { ctrlKey: true }).defaultPrevented).toBe(false);
    expect(press(page, 'End', { metaKey: true }).defaultPrevented).toBe(false);
    await page.waitForChanges();
    expect(input).not.toHaveBeenCalled();
  });
});

describe('empty-tortilla-knob — value model', () => {
  it('a key writes value back before the events, with the bare number', async () => {
    const page = await mount('value="50"');
    const seen: Array<[string, number, number]> = [];
    for (const type of ['emptyTortillaKnobInput', 'emptyTortillaKnobChange']) {
      page.root!.addEventListener(type, (e) =>
        seen.push([type, (e as CustomEvent).detail, (page.root as any).value]),
      );
    }
    key(page, 'ArrowUp');
    await page.waitForChanges();
    expect(seen).toEqual([
      ['emptyTortillaKnobInput', 51, 51],
      ['emptyTortillaKnobChange', 51, 51],
    ]);
  });

  it('a prevented change puts the previous value back', async () => {
    const page = await mount('value="50"');
    page.root!.addEventListener('emptyTortillaKnobChange', (e) => e.preventDefault());
    key(page, 'ArrowUp');
    await page.waitForChanges();
    expect((page.root as any).value).toBe(50);
    expect(dial(page).getAttribute('aria-valuenow')).toBe('50');
  });

  it('value="" is min, and the keys still work', async () => {
    const page = await mount('value="" min="10"');
    expect(dial(page).getAttribute('aria-valuenow')).toBe('10');
    key(page, 'ArrowUp');
    await page.waitForChanges();
    expect(dial(page).getAttribute('aria-valuenow')).toBe('11');
  });

  it('min, max and step changed after load re-apply the value', async () => {
    const page = await mount('value="500"');
    expect(dial(page).getAttribute('aria-valuenow')).toBe('100');
    (page.root as any).max = 1000;
    await page.waitForChanges();
    expect(dial(page).getAttribute('aria-valuenow')).toBe('500');
    (page.root as any).step = 300;
    await page.waitForChanges();
    expect(dial(page).getAttribute('aria-valuenow')).toBe('600');
  });

  it('fires nothing at load or for a value set from script', async () => {
    const change = vi.fn();
    const page = await newSpecPage({
      components: [EmptyTortillaKnob, EmptyTortillaLabel],
      html: '<div></div>',
    });
    page.doc.addEventListener('emptyTortillaKnobChange', change);
    page.doc.addEventListener('emptyTortillaKnobInput', change);
    page.root!.innerHTML = '<empty-tortilla-knob default-value="30"></empty-tortilla-knob>';
    await page.waitForChanges();
    (page.root!.firstElementChild as any).value = 70;
    await page.waitForChanges();
    expect(change).not.toHaveBeenCalled();
  });

  it('a reset without default-value returns to the loaded value, and only reports a change', async () => {
    const page = await mount('value="40"');
    const change = vi.fn();
    page.root!.addEventListener('emptyTortillaKnobChange', change);
    (page.rootInstance as any).formResetCallback();
    expect(change).not.toHaveBeenCalled();
    key(page, 'End');
    await page.waitForChanges();
    change.mockClear();
    (page.rootInstance as any).formResetCallback();
    await page.waitForChanges();
    expect(dial(page).getAttribute('aria-valuenow')).toBe('40');
    expect((page.root as any).value).toBe(40);
    expect(change.mock.calls.map((c) => c[0].detail)).toEqual([40]);
  });

  it('a browser restore sets the value without an event', async () => {
    const page = await mount('');
    const change = vi.fn();
    page.root!.addEventListener('emptyTortillaKnobChange', change);
    (page.rootInstance as any).formStateRestoreCallback('["64"]');
    await page.waitForChanges();
    expect(dial(page).getAttribute('aria-valuenow')).toBe('64');
    expect(change).not.toHaveBeenCalled();
  });

  it('required shows the label marker but puts no aria-required on the dial', async () => {
    const page = await mount('required');
    expect(dial(page).hasAttribute('aria-required')).toBe(false);
    expect(page.root!.querySelector('[data-part="required-indicator"]')).not.toBeNull();
  });

  it('the output is not live by default; outputLive sets its urgency', async () => {
    const off = await mount('show-output');
    expect(off.root!.querySelector('output')!.getAttribute('aria-live')).toBe('off');
    const polite = await mount('show-output output-live="polite"');
    expect(polite.root!.querySelector('output')!.getAttribute('aria-live')).toBe('polite');
  });

  it('a host aria-label moves onto the dial', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaKnob, EmptyTortillaLabel],
      html: '<empty-tortilla-knob aria-label="Gain"></empty-tortilla-knob>',
    });
    expect(page.root!.hasAttribute('aria-label')).toBe(false);
    expect(dial(page).getAttribute('aria-label')).toBe('Gain');
  });
});
