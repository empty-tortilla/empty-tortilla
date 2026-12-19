// The notice under the header of both pages that says the ready-made themes exist
// (css-themes.empty-tortilla.com): an empty-tortilla-alert on a band of the page. It is written
// in each page's HTML, so it is there at first paint and without this script.
//
// Its dismiss button puts it away for good. The choice is kept under `STORAGE_KEY`; the inline
// script in each page's <head> reads the same key before first paint, so a dismissed notice
// never flashes on the next page. Storybook's docs pages show the same notice and keep the
// same key (apps/storybook/.storybook/themes-notice.ts): it is served from this origin, so one
// dismissal covers both.
import '@empty-tortilla/core/components/empty-tortilla-alert.js';
import '@empty-tortilla/core/components/empty-tortilla-badge.js';
import '@empty-tortilla/core/components/empty-tortilla-link.js';

const STORAGE_KEY = 'empty-tortilla-themes-notice';
const DISMISSED = 'dismissed';
const root = document.documentElement;

document.querySelector('.themes-notice')?.addEventListener('emptyTortillaAlertDismiss', () => {
  try {
    localStorage.setItem(STORAGE_KEY, DISMISSED);
  } catch {
    // Not kept (storage is blocked): it is still put away on this page.
  }
  // The band goes with the alert (site.css), and with it the button that had focus. Focus
  // moves to the page's content, where the next Tab carries on, instead of falling back to the
  // top of the document.
  root.dataset.themesNotice = DISMISSED;
  document.querySelector<HTMLElement>('main')?.focus({ preventScroll: true });
});
// The other page, or Storybook, open in another tab, dismissed it.
addEventListener('storage', (event) => {
  if (event.key === STORAGE_KEY && event.newValue === DISMISSED) {
    root.dataset.themesNotice = DISMISSED;
  }
});
