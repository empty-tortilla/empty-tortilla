import { afterEach, vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaToast } from './toast';
import { EmptyTortillaAlert } from '../alert/alert';
import { EmptyTortillaToastProvider } from './toast-provider';

/** The entries of one lane of an announcer: one text node each, never child blocks. */
const lane_ = (root: Element, announcer: string, lane: string) =>
  Array.from(root.querySelectorAll(`${announcer} [data-lane="${lane}"] > div`)).map((entry) =>
    entry.children.length ? 'child blocks' : entry.textContent,
  );

describe('empty-tortilla-toast', () => {
  describe('rendering', () => {
    it('renders its outer element with data-state and data-variant', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaToast, EmptyTortillaAlert],
        html: `<empty-tortilla-toast toast-id="t1" variant="success" heading="Saved" toast-state="visible"></empty-tortilla-toast>`,
      });
      const root = page.root!.querySelector('[data-empty-tortilla-component-name="toast"]')!;
      expect(root.getAttribute('data-state')).toBe('visible');
      expect(root.getAttribute('data-variant')).toBe('success');
    });

    it('renders title text', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaToast, EmptyTortillaAlert],
        html: `<empty-tortilla-toast toast-id="t1" heading="Hello toast" toast-state="visible"></empty-tortilla-toast>`,
      });
      expect(page.root!.querySelector('[data-part="title"]')!.textContent).toContain('Hello toast');
    });

    it('renders description when provided', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaToast, EmptyTortillaAlert],
        html: `<empty-tortilla-toast toast-id="t1" heading="Hi" description="Some detail" toast-state="visible"></empty-tortilla-toast>`,
      });
      expect(page.root!.querySelector('[data-part="description"]')!.textContent).toContain(
        'Some detail',
      );
    });

    it('on its own, an error toast is read assertively, another variant politely', async () => {
      for (const [variant, lane] of [
        ['error', 'assertive'],
        ['info', 'polite'],
      ]) {
        const page = await newSpecPage({
          components: [EmptyTortillaToast, EmptyTortillaAlert],
          html: `<empty-tortilla-toast toast-id="t1" variant="${variant}" heading="Heads" description="Body" toast-state="visible"></empty-tortilla-toast>`,
        });
        const root = page.root!.querySelector('[data-empty-tortilla-component-name="alert"]')!;
        expect(root.hasAttribute('role')).toBe(false);
        await new Promise((r) => setTimeout(r, 300));
        expect(lane_(page.root!, '[data-part="announcement"]', lane)).toEqual(['Heads. Body']);
      }
    });

    it('renders dismiss button by default', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaToast, EmptyTortillaAlert],
        html: `<empty-tortilla-toast toast-id="t1" heading="Test" toast-state="visible"></empty-tortilla-toast>`,
      });
      expect(page.root!.querySelector('[data-part="close-button"]')).not.toBeNull();
    });

    it('hides dismiss button when dismissible is false', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaToast, EmptyTortillaAlert],
        html: `<empty-tortilla-toast toast-id="t1" heading="Test" dismissible="false" toast-state="visible"></empty-tortilla-toast>`,
      });
      expect(page.root!.querySelector('[data-part="close-button"]')).toBeNull();
    });
  });

  describe('events', () => {
    it('emits emptyTortillaToastDismiss with toastId when close button is clicked', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaToast, EmptyTortillaAlert],
        html: `<empty-tortilla-toast toast-id="abc-123" heading="Test" toast-state="visible"></empty-tortilla-toast>`,
      });
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaToastDismiss', spy);
      page.root!.querySelector<HTMLButtonElement>('[data-part="close-button"]')!.click();
      await page.waitForChanges();
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy.mock.calls[0][0].detail).toEqual({ id: 'abc-123' });
    });
  });

  describe('accessibility', () => {
    it('passes axe audit — info variant', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaToast, EmptyTortillaAlert],
        html: `<empty-tortilla-toast toast-id="t1" variant="info" heading="File saved" toast-state="visible"></empty-tortilla-toast>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — error variant', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaToast, EmptyTortillaAlert],
        html: `<empty-tortilla-toast toast-id="t1" variant="error" heading="Upload failed" toast-state="visible"></empty-tortilla-toast>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
});

describe('empty-tortilla-toast-provider', () => {
  describe('rendering', () => {
    it('renders a region with aria-label="Notifications"', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaToastProvider, EmptyTortillaToast, EmptyTortillaAlert],
        html: `<empty-tortilla-toast-provider></empty-tortilla-toast-provider>`,
      });
      const region = page.root!.querySelector(
        '[data-empty-tortilla-component-name="toast-provider"]',
      )!;
      expect(region.getAttribute('role')).toBe('region');
      expect(region.getAttribute('aria-label')).toBe('Notifications');
      // Not a live region: the toasts fill in over several mutations as they render.
      expect(region.hasAttribute('aria-live')).toBe(false);
      // The announcer is beside the region, there from the first render.
      const status = page.root!.querySelector('[data-part="status"]')!;
      expect(region.contains(status)).toBe(false);
      expect(
        Array.from(status.querySelectorAll('[data-lane]')).map((l) => l.getAttribute('aria-live')),
      ).toEqual(['polite', 'assertive']);
    });

    it('reads each toast once, whole, in order; the toasts themselves are silent', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaToastProvider, EmptyTortillaToast, EmptyTortillaAlert],
        html: `<empty-tortilla-toast-provider></empty-tortilla-toast-provider>`,
      });
      const provider = page.rootInstance as EmptyTortillaToastProvider;
      await new Promise((r) => setTimeout(r, 200)); // past the announcer's first-write wait
      await provider.add({ heading: 'Hello!', description: 'This is a default toast.' });
      await provider.add({ heading: 'Second', duration: 0 });
      await page.waitForChanges();
      expect(lane_(page.root!, '[data-part="status"]', 'polite')).toEqual([
        'Hello! This is a default toast.',
        'Second',
      ]);
      expect((page.root!.querySelector('empty-tortilla-toast') as any).live).toBe('off');
      await new Promise((r) => setTimeout(r, 300));
      // negative check: past the alert's settle delay, the toasts' own announcers stayed silent
      expect(
        page.root!.querySelectorAll('[data-part="announcement"] [data-lane] > div').length,
      ).toBe(0);
    });

    it('urgency: the toast own live, else an error interrupts, provider live off silences', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaToastProvider, EmptyTortillaToast, EmptyTortillaAlert],
        html: `<empty-tortilla-toast-provider></empty-tortilla-toast-provider>`,
      });
      const provider = page.rootInstance as EmptyTortillaToastProvider;
      await new Promise((r) => setTimeout(r, 200));
      await provider.add({ heading: 'Upload failed', variant: 'error', duration: 0 });
      await provider.add({ heading: 'Quiet error', variant: 'error', live: 'polite', duration: 0 });
      await provider.add({ heading: 'Hidden', live: 'off', duration: 0 });
      const lanes = () => ({
        polite: lane_(page.root!, '[data-part="status"]', 'polite'),
        assertive: lane_(page.root!, '[data-part="status"]', 'assertive'),
      });
      expect(lanes()).toEqual({ polite: ['Quiet error'], assertive: ['Upload failed'] });
      (page.root as any).live = 'off';
      await page.waitForChanges();
      await provider.add({ heading: 'Muted error', variant: 'error', duration: 0 });
      await provider.add({ heading: 'Own voice', live: 'assertive', duration: 0 });
      expect(lanes()).toEqual({
        polite: ['Quiet error'],
        assertive: ['Upload failed', 'Own voice'],
      });
    });

    it('sets data-placement on the outer element', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaToastProvider, EmptyTortillaToast, EmptyTortillaAlert],
        html: `<empty-tortilla-toast-provider placement="top-right"></empty-tortilla-toast-provider>`,
      });
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="toast-provider"]')!
          .getAttribute('data-placement'),
      ).toBe('top-right');
    });

    it('writes a logical placement as the side it lands on, mirrored in RTL', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaToastProvider, EmptyTortillaToast, EmptyTortillaAlert],
        html: `<empty-tortilla-toast-provider placement="bottom-end"></empty-tortilla-toast-provider>
          <div dir="rtl"><empty-tortilla-toast-provider placement="top-start"></empty-tortilla-toast-provider></div>`,
      });
      const regions = page.body.querySelectorAll(
        '[data-empty-tortilla-component-name="toast-provider"]',
      );
      expect(regions[0].getAttribute('data-placement')).toBe('bottom-right');
      expect(regions[1].getAttribute('data-placement')).toBe('top-right');
    });
  });

  describe('add / dismiss lifecycle', () => {
    it('add() renders a toast element', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaToastProvider, EmptyTortillaToast, EmptyTortillaAlert],
        html: `<empty-tortilla-toast-provider></empty-tortilla-toast-provider>`,
      });
      await (page.rootInstance as EmptyTortillaToastProvider).add({
        heading: 'Hello',
        variant: 'info',
      });
      await page.waitForChanges();
      expect(page.root!.querySelectorAll('empty-tortilla-toast').length).toBe(1);
    });

    it('add() returns a string id', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaToastProvider, EmptyTortillaToast, EmptyTortillaAlert],
        html: `<empty-tortilla-toast-provider></empty-tortilla-toast-provider>`,
      });
      const id = await (page.rootInstance as EmptyTortillaToastProvider).add({ heading: 'Test' });
      expect(typeof id).toBe('string');
      expect(id.length).toBeGreaterThan(0);
    });

    it('dismiss() removes the toast element', async () => {
      vi.useFakeTimers();
      const page = await newSpecPage({
        components: [EmptyTortillaToastProvider, EmptyTortillaToast, EmptyTortillaAlert],
        html: `<empty-tortilla-toast-provider></empty-tortilla-toast-provider>`,
      });
      const provider = page.rootInstance as EmptyTortillaToastProvider;
      const id = await provider.add({ heading: 'Hello' });
      await page.waitForChanges();
      expect(page.root!.querySelectorAll('empty-tortilla-toast').length).toBe(1);

      await provider.dismiss(id);
      vi.advanceTimersByTime(350);
      await page.waitForChanges();
      expect(page.root!.querySelectorAll('empty-tortilla-toast').length).toBe(0);
      vi.useRealTimers();
    });

    it('treats a maxVisible of 0 or less as no limit', async () => {
      for (const max of ['0', '-1']) {
        const page = await newSpecPage({
          components: [EmptyTortillaToastProvider, EmptyTortillaToast, EmptyTortillaAlert],
          html: `<empty-tortilla-toast-provider max-visible="${max}"></empty-tortilla-toast-provider>`,
        });
        const provider = page.rootInstance as EmptyTortillaToastProvider;
        await provider.add({ heading: 'A', duration: 0 });
        await provider.add({ heading: 'B', duration: 0 });
        await provider.add({ heading: 'C', duration: 0 });
        await page.waitForChanges();
        const states = Array.from(page.root!.querySelectorAll('empty-tortilla-toast')).map(
          (t) => (t as any).toastState,
        );
        expect(states.filter((st) => st !== 'leaving')).toHaveLength(3);
      }
    });

    it('keeps counting down after the provider is moved', async () => {
      vi.useFakeTimers();
      const page = await newSpecPage({
        components: [EmptyTortillaToastProvider, EmptyTortillaToast, EmptyTortillaAlert],
        html: `<div id="a"><empty-tortilla-toast-provider pause-on-window-blur="false"></empty-tortilla-toast-provider></div><div id="b"></div>`,
      });
      const el = page.body.querySelector('empty-tortilla-toast-provider') as any;
      await el.add({ heading: 'Moved', duration: 500 });
      await page.waitForChanges();
      vi.advanceTimersByTime(200);
      page.body.querySelector('#b')!.appendChild(el);
      await page.waitForChanges();
      // 300 ms were left: not gone at 250, gone (after the 300 ms exit) by 700.
      vi.advanceTimersByTime(250);
      await page.waitForChanges();
      expect(el.querySelector('empty-tortilla-toast')!.toastState).not.toBe('leaving');
      vi.advanceTimersByTime(450);
      await page.waitForChanges();
      expect(el.querySelectorAll('empty-tortilla-toast')).toHaveLength(0);
      vi.useRealTimers();
    });

    it('respects maxVisible — oldest is dismissed when at capacity', async () => {
      vi.useFakeTimers();
      const page = await newSpecPage({
        components: [EmptyTortillaToastProvider, EmptyTortillaToast, EmptyTortillaAlert],
        html: `<empty-tortilla-toast-provider max-visible="2"></empty-tortilla-toast-provider>`,
      });
      const provider = page.rootInstance as EmptyTortillaToastProvider;
      await provider.add({ heading: 'A', duration: 0 });
      await provider.add({ heading: 'B', duration: 0 });
      await page.waitForChanges();
      expect(page.root!.querySelectorAll('empty-tortilla-toast').length).toBe(2);

      // Adding a third should evict the first
      await provider.add({ heading: 'C', duration: 0 });
      vi.advanceTimersByTime(350);
      await page.waitForChanges();
      // Still 2 (or transitioning) — at most 2 at once
      const toasts = page.root!.querySelectorAll('empty-tortilla-toast');
      expect(toasts.length).toBeLessThanOrEqual(2);
      vi.useRealTimers();
    });
  });

  describe('pause, action, hotkey, live, update', () => {
    const COMPONENTS = [EmptyTortillaToastProvider, EmptyTortillaToast, EmptyTortillaAlert];
    const region = (page: { root?: Element | null }) =>
      page.root!.querySelector<HTMLElement>(
        '[data-empty-tortilla-component-name="toast-provider"]',
      )!;

    afterEach(() => vi.useRealTimers());

    it('pauses auto-dismiss while hovered and resumes with the time left', async () => {
      vi.useFakeTimers();
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-toast-provider></empty-tortilla-toast-provider>`,
      });
      const provider = page.rootInstance as EmptyTortillaToastProvider;
      await provider.add({ heading: 'Saved', duration: 1000 });
      await page.waitForChanges();
      vi.advanceTimersByTime(600);
      const hover = new Event('pointerenter') as any;
      hover.pointerType = 'mouse';
      region(page).dispatchEvent(hover);
      await page.waitForChanges();
      expect(region(page).hasAttribute('data-paused')).toBe(true);
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="toast"]')!
          .hasAttribute('data-paused'),
      ).toBe(true);
      vi.advanceTimersByTime(5000);
      await page.waitForChanges();
      expect(
        page.root!.querySelector('empty-tortilla-toast')!.getAttribute('toast-state') ??
          (page.root!.querySelector('empty-tortilla-toast') as any).toastState,
      ).not.toBe('leaving');
      const leave = new Event('pointerleave') as any;
      leave.pointerType = 'mouse';
      region(page).dispatchEvent(leave);
      vi.advanceTimersByTime(300);
      await page.waitForChanges();
      expect((page.root!.querySelector('empty-tortilla-toast') as any).toastState).toBe('visible');
      vi.advanceTimersByTime(150);
      await page.waitForChanges();
      expect((page.root!.querySelector('empty-tortilla-toast') as any).toastState).toBe('leaving');
    });

    it('pauses while focus is inside the region and while the window is blurred', async () => {
      vi.useFakeTimers();
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-toast-provider></empty-tortilla-toast-provider>`,
      });
      const provider = page.rootInstance as EmptyTortillaToastProvider;
      await provider.add({ heading: 'Saved', duration: 1000 });
      await page.waitForChanges();
      region(page).dispatchEvent(new Event('focusin'));
      vi.advanceTimersByTime(2000);
      await page.waitForChanges();
      expect((page.root!.querySelector('empty-tortilla-toast') as any).toastState).toBe('visible');
      page.win.dispatchEvent(new Event('blur'));
      region(page).dispatchEvent(new Event('focusout'));
      vi.advanceTimersByTime(2000);
      await page.waitForChanges();
      expect((page.root!.querySelector('empty-tortilla-toast') as any).toastState).toBe('visible');
      page.win.dispatchEvent(new Event('focus'));
      vi.advanceTimersByTime(1100);
      await page.waitForChanges();
      expect((page.root!.querySelector('empty-tortilla-toast') as any).toastState).toBe('leaving');
    });

    it('pauseOnInteraction=false keeps the timer running on hover', async () => {
      vi.useFakeTimers();
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-toast-provider></empty-tortilla-toast-provider>`,
      });
      const provider = page.rootInstance as EmptyTortillaToastProvider;
      provider.pauseOnInteraction = false;
      await provider.add({ heading: 'Saved', duration: 1000 });
      await page.waitForChanges();
      const hover = new Event('pointerenter') as any;
      hover.pointerType = 'mouse';
      region(page).dispatchEvent(hover);
      vi.advanceTimersByTime(1100);
      await page.waitForChanges();
      expect((page.root!.querySelector('empty-tortilla-toast') as any).toastState).toBe('leaving');
    });

    it('renders an action button; an actionable toast never auto-dismisses', async () => {
      vi.useFakeTimers();
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-toast-provider></empty-tortilla-toast-provider>`,
      });
      const provider = page.rootInstance as EmptyTortillaToastProvider;
      const onAction = vi.fn();
      const events: string[] = [];
      page.root!.addEventListener('emptyTortillaToastProviderAction', (e) =>
        events.push((e as CustomEvent<{ id: string }>).detail.id),
      );
      const id = await provider.add({
        heading: 'Deleted',
        actionLabel: 'Undo',
        onAction,
        duration: 1000,
      });
      await page.waitForChanges();
      const btn = page.root!.querySelector<HTMLButtonElement>('[data-part="action-button"]')!;
      expect(btn.textContent).toBe('Undo');
      expect(btn.getAttribute('type')).toBe('button');
      vi.advanceTimersByTime(10000);
      await page.waitForChanges();
      expect((page.root!.querySelector('empty-tortilla-toast') as any).toastState).toBe('visible');
      btn.click();
      await page.waitForChanges();
      expect(onAction).toHaveBeenCalledWith(id);
      expect(events).toEqual([id]);
      expect((page.root!.querySelector('empty-tortilla-toast') as any).toastState).toBe('leaving');
    });

    it('closeOnAction=false keeps the toast after its action', async () => {
      vi.useFakeTimers();
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-toast-provider></empty-tortilla-toast-provider>`,
      });
      const provider = page.rootInstance as EmptyTortillaToastProvider;
      await provider.add({ heading: 'Offline', actionLabel: 'Retry', closeOnAction: false });
      vi.advanceTimersByTime(50);
      await page.waitForChanges();
      page.root!.querySelector<HTMLButtonElement>('[data-part="action-button"]')!.click();
      await page.waitForChanges();
      expect((page.root!.querySelector('empty-tortilla-toast') as any).toastState).toBe('visible');
    });

    it("live 'assertive' reads the toast in the assertive lane", async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-toast-provider></empty-tortilla-toast-provider>`,
      });
      await (page.rootInstance as EmptyTortillaToastProvider).add({
        heading: 'Card declined',
        variant: 'warning',
        live: 'assertive',
      });
      await page.waitForChanges();
      await new Promise((r) => setTimeout(r, 200));
      expect(lane_(page.root!, '[data-part="status"]', 'assertive')).toEqual(['Card declined']);
      const alert = page.root!.querySelector('[data-empty-tortilla-component-name="alert"]')!;
      expect(alert.hasAttribute('role')).toBe(false);
    });

    it('update() reads the toast again when its text changed, not when only its timing did', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-toast-provider></empty-tortilla-toast-provider>`,
      });
      const provider = page.rootInstance as EmptyTortillaToastProvider;
      await new Promise((r) => setTimeout(r, 200));
      const id = await provider.add({ heading: 'Uploading…', duration: 0 });
      await provider.update(id, { duration: 4000 });
      await provider.update(id, { heading: 'Uploaded', variant: 'success' });
      expect(lane_(page.root!, '[data-part="status"]', 'polite')).toEqual([
        'Uploading…',
        'Uploaded',
      ]);
    });

    it('update() changes a toast in place; add() with a showing id upserts', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-toast-provider></empty-tortilla-toast-provider>`,
      });
      const provider = page.rootInstance as EmptyTortillaToastProvider;
      const id = await provider.add({ heading: 'Uploading…', duration: 0 });
      await page.waitForChanges();
      await provider.update(id, { heading: 'Uploaded', variant: 'success' });
      await page.waitForChanges();
      expect(page.root!.querySelectorAll('empty-tortilla-toast').length).toBe(1);
      expect(page.root!.querySelector('[data-part="title"]')!.textContent).toContain('Uploaded');
      const again = await provider.add({ id, heading: 'Uploaded twice' });
      await page.waitForChanges();
      expect(again).toBe(id);
      expect(page.root!.querySelectorAll('empty-tortilla-toast').length).toBe(1);
      expect(page.root!.querySelector('[data-part="title"]')!.textContent).toContain(
        'Uploaded twice',
      );
    });

    it('re-adding an id while its toast is leaving keeps the new toast', async () => {
      vi.useFakeTimers();
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-toast-provider></empty-tortilla-toast-provider>`,
      });
      const provider = page.rootInstance as EmptyTortillaToastProvider;
      await provider.add({ id: 'net', heading: 'Offline', duration: 0 });
      await page.waitForChanges();
      await provider.dismiss('net');
      vi.advanceTimersByTime(100);
      await provider.add({ id: 'net', heading: 'Back online', duration: 0 });
      vi.advanceTimersByTime(700);
      await page.waitForChanges();
      const toasts = Array.from(page.root!.querySelectorAll('empty-tortilla-toast')) as any[];
      expect(toasts.map((t) => `${t.heading}:${t.toastState}`)).toEqual(['Back online:visible']);
    });

    it('forwards closeLabel (provider-wide and per toast) and the toast class props', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-toast-provider close-label="Fermer" toast-class="t-outer" icon-class="t-icon" title-class="t-title" description-class="t-desc" close-button-class="t-close" progress-bar-class="t-bar"></empty-tortilla-toast-provider>`,
      });
      const provider = page.rootInstance as EmptyTortillaToastProvider;
      await provider.add({ heading: 'Enregistré', description: 'Détail', duration: 1000 });
      await provider.add({ heading: 'Autre', closeLabel: 'Ignorer', duration: 0 });
      await page.waitForChanges();
      const [first, second] = Array.from(page.root!.querySelectorAll('empty-tortilla-toast'));
      expect(first.querySelector('[data-part="close-button"]')!.getAttribute('aria-label')).toBe(
        'Fermer',
      );
      expect(second.querySelector('[data-part="close-button"]')!.getAttribute('aria-label')).toBe(
        'Ignorer',
      );
      const has = (sel: string, cls: string) =>
        expect(first.querySelector(sel)!.classList.contains(cls)).toBe(true);
      has('[data-empty-tortilla-component-name="toast"]', 't-outer');
      has('[data-part="icon"]', 't-icon');
      has('[data-part="title"]', 't-title');
      has('[data-part="description"]', 't-desc');
      has('[data-part="close-button"]', 't-close');
      has('[data-part="progress-bar"]', 't-bar');
    });

    it('touch contact pauses only while the finger is down; mouse hover pauses until it leaves', async () => {
      vi.useFakeTimers();
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-toast-provider></empty-tortilla-toast-provider>`,
      });
      const provider = page.rootInstance as EmptyTortillaToastProvider;
      await provider.add({ heading: 'Saved', duration: 1000 });
      await page.waitForChanges();
      const fire = (type: string, pointerType: string) => {
        const ev = new Event(type) as any;
        ev.pointerType = pointerType;
        region(page).dispatchEvent(ev);
      };
      // A tap: pointerenter + pointerdown … pointerup + pointerleave; a compatibility
      // mouseenter follows with no mouseleave.
      fire('pointerenter', 'touch');
      fire('pointerdown', 'touch');
      await page.waitForChanges();
      expect(region(page).hasAttribute('data-paused')).toBe(true);
      fire('pointerup', 'touch');
      fire('pointerleave', 'touch');
      region(page).dispatchEvent(new Event('mouseenter'));
      await page.waitForChanges();
      expect(region(page).hasAttribute('data-paused')).toBe(false);
      fire('pointerenter', 'mouse');
      await page.waitForChanges();
      expect(region(page).hasAttribute('data-paused')).toBe(true);
      fire('pointerleave', 'mouse');
      await page.waitForChanges();
      expect(region(page).hasAttribute('data-paused')).toBe(false);
    });

    it('the region is programmatically focusable (the hotkey target), not a Tab stop', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-toast-provider></empty-tortilla-toast-provider>`,
      });
      expect(region(page).getAttribute('tabindex')).toBe('-1');
      // The focus round-trip itself is covered in toast.e2e.ts (mock-doc has no focus).
    });
  });

  describe('accessibility', () => {
    it('passes axe audit — empty provider', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaToastProvider, EmptyTortillaToast, EmptyTortillaAlert],
        html: `<empty-tortilla-toast-provider></empty-tortilla-toast-provider>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });
});
