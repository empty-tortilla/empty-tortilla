import type { Locator, Page } from '@playwright/test';

export interface SyntheticKey {
  key: string;
  altKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  /**
   * `'ime'`: a `compositionstart` on the target first, then the keydown with
   * `isComposing: true` and `keyCode` 229 (Chrome/Firefox while a candidate window is open).
   * `'safari'`: the keydown alone with `keyCode` 229 and `isComposing: false` (Safari's
   * confirming Enter, fired just after `compositionend`).
   */
  composing?: 'ime' | 'safari';
}

/**
 * Dispatches one cancelable, bubbling `keydown` on `target` and returns whether a handler
 * called `preventDefault()`. For what a real key press cannot express headless: a key while an
 * IME composes, or a browser shortcut (Alt+ArrowLeft) whose default must stay uncancelled.
 */
export async function dispatchKey(target: Locator, init: SyntheticKey): Promise<boolean> {
  return target.evaluate((el, k) => {
    if (k.composing === 'ime') {
      el.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true, data: '' }));
    }
    const ev = new KeyboardEvent('keydown', {
      key: k.key,
      altKey: !!k.altKey,
      ctrlKey: !!k.ctrlKey,
      metaKey: !!k.metaKey,
      shiftKey: !!k.shiftKey,
      isComposing: k.composing === 'ime',
      bubbles: true,
      cancelable: true,
      composed: true,
    });
    if (k.composing) Object.defineProperty(ev, 'keyCode', { value: 229 });
    el.dispatchEvent(ev);
    return ev.defaultPrevented;
  }, init);
}

/** Waits one animation frame, so a re-render a handler might have queued has happened. */
export async function nextFrame(page: Page): Promise<void> {
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
}

/**
 * What an on-screen keyboard sends to the focused element: one cancelable `beforeinput`
 * (`insertText` with `data`, or a `delete…` type). Returns whether it was cancelled.
 * Chromium's `page.keyboard.insertText` does this for real; Firefox's does not fire it.
 */
export async function virtualInput(page: Page, inputType: string, data?: string): Promise<boolean> {
  return page.evaluate(
    ([type, text]) => {
      const el = document.activeElement as HTMLElement;
      const ev = new InputEvent('beforeinput', {
        inputType: type,
        data: text ?? null,
        bubbles: true,
        cancelable: true,
      });
      el.dispatchEvent(ev);
      return ev.defaultPrevented;
    },
    [inputType, data] as const,
  );
}
