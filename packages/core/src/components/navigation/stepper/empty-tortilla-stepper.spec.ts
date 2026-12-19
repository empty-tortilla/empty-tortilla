import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaStepper } from './empty-tortilla-stepper';
import { EmptyTortillaStepperItem } from './empty-tortilla-stepper-item';

const COMPONENTS = [EmptyTortillaStepper, EmptyTortillaStepperItem];

const BASIC = `
  <empty-tortilla-stepper aria-label="Checkout steps">
    <empty-tortilla-stepper-item value="cart" label="Cart"></empty-tortilla-stepper-item>
    <empty-tortilla-stepper-item value="shipping" label="Shipping"></empty-tortilla-stepper-item>
    <empty-tortilla-stepper-item value="payment" label="Payment"></empty-tortilla-stepper-item>
  </empty-tortilla-stepper>
`;

const withStep = (step: number) => `
  <empty-tortilla-stepper aria-label="Steps" step="${step}">
    <empty-tortilla-stepper-item value="a" label="Step A"></empty-tortilla-stepper-item>
    <empty-tortilla-stepper-item value="b" label="Step B"></empty-tortilla-stepper-item>
    <empty-tortilla-stepper-item value="c" label="Step C"></empty-tortilla-stepper-item>
  </empty-tortilla-stepper>
`;

describe('empty-tortilla-stepper', () => {
  // ── Rendering ─────────────────────────────────────────────────────────────

  describe('rendering', () => {
    it('renders a <nav> with role landmark', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC });
      expect(
        page.root!.querySelector('nav[data-empty-tortilla-component-name="stepper"]'),
      ).not.toBeNull();
    });

    it('renders a <div data-part="list" role="list">', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC });
      const list = page.root!.querySelector('div[data-part="list"]');
      expect(list).not.toBeNull();
      expect(list!.getAttribute('role')).toBe('list');
    });

    it('renders aria-label on nav', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC });
      expect(page.root!.querySelector('nav')!.getAttribute('aria-label')).toBe('Checkout steps');
    });

    it('renders data-orientation="horizontal" by default', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="stepper"]')!
          .getAttribute('data-orientation'),
      ).toBe('horizontal');
    });

    it('renders data-orientation="vertical" when set', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-stepper aria-label="Steps" orientation="vertical">
          <empty-tortilla-stepper-item value="a" label="A"></empty-tortilla-stepper-item>
        </empty-tortilla-stepper>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="stepper"]')!
          .getAttribute('data-orientation'),
      ).toBe('vertical');
    });

    it('renders three step elements with role="listitem"', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC });
      const steps = page.root!.querySelectorAll(
        '[data-empty-tortilla-component-name="stepper-item"]',
      );
      expect(steps).toHaveLength(3);
      steps.forEach((s) => expect(s.getAttribute('role')).toBe('listitem'));
    });

    it('renders indicator, label, separator parts on each item', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC });
      const items = page.root!.querySelectorAll(
        '[data-empty-tortilla-component-name="stepper-item"]',
      );
      items.forEach((item) => {
        expect(item.querySelector('[data-part="indicator"]')).not.toBeNull();
        expect(item.querySelector('[data-part="label"]')).not.toBeNull();
        expect(item.querySelector('[data-part="separator"]')).not.toBeNull();
      });
    });

    it('renders description when prop is set', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-stepper aria-label="S">
          <empty-tortilla-stepper-item value="a" label="A" description="Sub text"></empty-tortilla-stepper-item>
        </empty-tortilla-stepper>`,
      });
      const desc = page.root!.querySelector('[data-part="description"]');
      expect(desc).not.toBeNull();
      expect(desc!.textContent).toBe('Sub text');
    });

    it('does not render description element when prop is absent', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC });
      expect(page.root!.querySelector('[data-part="description"]')).toBeNull();
    });
  });

  // ── Step state ─────────────────────────────────────────────────────────────

  describe('step state', () => {
    it('first step is active by default (no step prop)', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC });
      const buttons = page.root!.querySelectorAll<HTMLButtonElement>('button[data-part="item"]');
      expect(buttons[0].getAttribute('aria-current')).toBe('step');
      expect(buttons[0].getAttribute('data-state')).toBe('active');
    });

    it('step=1 makes second button active, first completed', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: withStep(1) });
      const buttons = page.root!.querySelectorAll<HTMLButtonElement>('button[data-part="item"]');
      expect(buttons[0].getAttribute('data-state')).toBe('completed');
      expect(buttons[0].getAttribute('aria-current')).toBe('false');
      expect(buttons[1].getAttribute('data-state')).toBe('active');
      expect(buttons[1].getAttribute('aria-current')).toBe('step');
      expect(buttons[2].getAttribute('data-state')).toBe('upcoming');
    });

    it('step=2 marks first two as completed', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: withStep(2) });
      const buttons = page.root!.querySelectorAll<HTMLButtonElement>('button[data-part="item"]');
      expect(buttons[0].getAttribute('data-state')).toBe('completed');
      expect(buttons[1].getAttribute('data-state')).toBe('completed');
      expect(buttons[2].getAttribute('data-state')).toBe('active');
    });

    it('marks each connector completed once its step is behind the current one', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: withStep(1) });
      const separators = () =>
        Array.from(page.root!.querySelectorAll('[data-part="separator"]')).map((s) =>
          s.getAttribute('data-state'),
        );
      expect(separators()).toEqual(['completed', 'upcoming', 'upcoming']);
      page.root!.setAttribute('step', '2');
      await page.waitForChanges();
      expect(separators()).toEqual(['completed', 'completed', 'upcoming']);
      page.root!.setAttribute('step', '0');
      await page.waitForChanges();
      expect(separators()).toEqual(['upcoming', 'upcoming', 'upcoming']);
    });

    it('a disabled step behind the current one keeps its connector completed', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-stepper aria-label="S" step="2">
          <empty-tortilla-stepper-item value="a" label="A"></empty-tortilla-stepper-item>
          <empty-tortilla-stepper-item value="b" label="B" disabled></empty-tortilla-stepper-item>
          <empty-tortilla-stepper-item value="c" label="C"></empty-tortilla-stepper-item>
        </empty-tortilla-stepper>`,
      });
      const buttons = page.root!.querySelectorAll('button[data-part="item"]');
      expect(buttons[1].getAttribute('data-state')).toBe('disabled');
      expect(
        Array.from(page.root!.querySelectorAll('[data-part="separator"]')).map((s) =>
          s.getAttribute('data-state'),
        ),
      ).toEqual(['completed', 'completed', 'upcoming']);
    });

    it('defaultStep sets initial active step', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-stepper aria-label="S" default-step="1">
          <empty-tortilla-stepper-item value="a" label="A"></empty-tortilla-stepper-item>
          <empty-tortilla-stepper-item value="b" label="B"></empty-tortilla-stepper-item>
          <empty-tortilla-stepper-item value="c" label="C"></empty-tortilla-stepper-item>
        </empty-tortilla-stepper>`,
      });
      const buttons = page.root!.querySelectorAll<HTMLButtonElement>('button[data-part="item"]');
      expect(buttons[1].getAttribute('data-state')).toBe('active');
    });
  });

  // ── Click navigation ───────────────────────────────────────────────────────

  describe('click navigation', () => {
    it('clicking a step updates active state (uncontrolled)', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC });
      const buttons = page.root!.querySelectorAll<HTMLButtonElement>('button[data-part="item"]');
      buttons[2].click();
      await page.waitForChanges();
      expect(buttons[2].getAttribute('data-state')).toBe('active');
      expect(buttons[2].getAttribute('aria-current')).toBe('step');
    });

    it('clicking a step emits emptyTortillaStepperChange with its index', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC });
      const events: number[] = [];
      page.root!.addEventListener('emptyTortillaStepperChange', (e: Event) => {
        events.push((e as CustomEvent).detail);
      });
      const buttons = page.root!.querySelectorAll<HTMLButtonElement>('button[data-part="item"]');
      buttons[1].click();
      await page.waitForChanges();
      expect(events).toEqual([1]);
      expect((page.root as any).step).toBe(1);
    });

    it('clicking a disabled item does not emit or change step', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-stepper aria-label="S">
          <empty-tortilla-stepper-item value="a" label="A"></empty-tortilla-stepper-item>
          <empty-tortilla-stepper-item value="b" label="B" disabled></empty-tortilla-stepper-item>
          <empty-tortilla-stepper-item value="c" label="C"></empty-tortilla-stepper-item>
        </empty-tortilla-stepper>`,
      });
      const events: unknown[] = [];
      page.root!.addEventListener('emptyTortillaStepperChange', () => events.push(1));
      const buttons = page.root!.querySelectorAll<HTMLButtonElement>('button[data-part="item"]');
      buttons[1].click();
      await page.waitForChanges();
      expect(events).toHaveLength(0);
      expect(buttons[0].getAttribute('data-state')).toBe('active');
    });
  });

  // ── Linear mode ────────────────────────────────────────────────────────────

  describe('linear mode', () => {
    it('upcoming steps have disabled attribute in linear mode', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-stepper aria-label="S" linear step="1">
          <empty-tortilla-stepper-item value="a" label="A"></empty-tortilla-stepper-item>
          <empty-tortilla-stepper-item value="b" label="B"></empty-tortilla-stepper-item>
          <empty-tortilla-stepper-item value="c" label="C"></empty-tortilla-stepper-item>
        </empty-tortilla-stepper>`,
      });
      const buttons = page.root!.querySelectorAll<HTMLButtonElement>('button[data-part="item"]');
      expect(buttons[0].hasAttribute('disabled')).toBe(false);
      expect(buttons[1].hasAttribute('disabled')).toBe(false);
      expect(buttons[2].hasAttribute('disabled')).toBe(true);
      expect(buttons[2].getAttribute('aria-disabled')).toBe('true');
    });

    it('completed and current steps have no disabled attribute in linear mode', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-stepper aria-label="S" linear step="2">
          <empty-tortilla-stepper-item value="a" label="A"></empty-tortilla-stepper-item>
          <empty-tortilla-stepper-item value="b" label="B"></empty-tortilla-stepper-item>
          <empty-tortilla-stepper-item value="c" label="C"></empty-tortilla-stepper-item>
        </empty-tortilla-stepper>`,
      });
      const buttons = page.root!.querySelectorAll<HTMLButtonElement>('button[data-part="item"]');
      expect(buttons[0].hasAttribute('disabled')).toBe(false);
      expect(buttons[1].hasAttribute('disabled')).toBe(false);
      expect(buttons[2].hasAttribute('disabled')).toBe(false);
    });
  });

  // ── Controlled mode ────────────────────────────────────────────────────────

  describe('value model', () => {
    it('a prevented Change keeps the current step', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: withStep(0) });
      page.root!.addEventListener('emptyTortillaStepperChange', (e) => e.preventDefault());
      const buttons = page.root!.querySelectorAll<HTMLButtonElement>('button[data-part="item"]');
      buttons[2].click();
      await page.waitForChanges();
      expect(buttons[0].getAttribute('data-state')).toBe('active');
      expect((page.root as any).step).toBe(0);
    });

    it('a step written from script fires nothing', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: withStep(0) });
      const events: unknown[] = [];
      page.root!.addEventListener('emptyTortillaStepperChange', () => events.push(1));
      (page.root as any).step = 1;
      await page.waitForChanges();
      const buttons = page.root!.querySelectorAll<HTMLButtonElement>('button[data-part="item"]');
      expect(buttons[1].getAttribute('data-state')).toBe('active');
      expect(events).toHaveLength(0);
    });

    it('describes completed steps, and moves a host aria-label onto the nav', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: withStep(2).replace(
          'aria-label="Steps"',
          'aria-label="Steps" completed-label="Done"',
        ),
      });
      expect(page.root!.hasAttribute('aria-label')).toBe(false);
      expect(page.root!.querySelector('nav')!.getAttribute('aria-label')).toBe('Steps');
      const buttons = page.root!.querySelectorAll<HTMLButtonElement>('button[data-part="item"]');
      const id = buttons[0].getAttribute('aria-describedby')!;
      expect(page.root!.querySelector(`#${id}`)!.textContent).toBe('Done');
      expect(buttons[1].getAttribute('aria-describedby')).toBe(id);
      expect(buttons[2].hasAttribute('aria-describedby')).toBe(false);
    });

    it('updates when step prop changes', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: withStep(0) });
      page.root!.setAttribute('step', '2');
      await page.waitForChanges();
      const buttons = page.root!.querySelectorAll<HTMLButtonElement>('button[data-part="item"]');
      expect(buttons[2].getAttribute('data-state')).toBe('active');
    });
  });

  // ── Tab stops ────────────────────────────────────────────────────────

  describe('tab stops', () => {
    it('every step is a Tab stop (no roving tabindex on a list of buttons)', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: withStep(1) });
      const buttons = page.root!.querySelectorAll<HTMLButtonElement>('button[data-part="item"]');
      buttons.forEach((btn) => expect(btn.hasAttribute('tabindex')).toBe(false));
    });
  });

  // ── Axe ───────────────────────────────────────────────────────────────────

  describe('axe', () => {
    it('has no violations — default', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC });
      expect(await axe(page.body!.innerHTML)).toHaveNoViolations();
    });

    it('has no violations — step=1', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: withStep(1) });
      expect(await axe(page.body!.innerHTML)).toHaveNoViolations();
    });

    it('has no violations — linear mode', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `
          <empty-tortilla-stepper aria-label="Steps" linear step="1">
            <empty-tortilla-stepper-item value="a" label="A"></empty-tortilla-stepper-item>
            <empty-tortilla-stepper-item value="b" label="B"></empty-tortilla-stepper-item>
            <empty-tortilla-stepper-item value="c" label="C"></empty-tortilla-stepper-item>
          </empty-tortilla-stepper>
        `,
      });
      expect(await axe(page.body!.innerHTML)).toHaveNoViolations();
    });
  });
  describe('keyboard modifiers', () => {
    it('Alt, Ctrl or Meta + Arrow is left to the browser (Alt+ArrowLeft is Back)', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: BASIC });
      const buttons = page.root!.querySelectorAll<HTMLButtonElement>('button[data-part="item"]');
      const press = (init: KeyboardEventInit) => {
        const e = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
        buttons[1].dispatchEvent(e);
        return e.defaultPrevented;
      };
      expect(press({ key: 'ArrowRight' })).toBe(true);
      expect(press({ key: 'ArrowLeft', altKey: true })).toBe(false);
      expect(press({ key: 'ArrowRight', ctrlKey: true })).toBe(false);
      expect(press({ key: 'Home', metaKey: true })).toBe(false);
    });
  });
});
