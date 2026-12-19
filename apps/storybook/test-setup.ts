import { afterEach } from 'vitest';
import { isTestRunner } from '../../packages/core/src/story-utils';

// Every play is wrapped in `inTestRunner()` and skips itself outside automation. If the
// runner ever stops announcing itself, every play would silently pass by doing nothing —
// so the run refuses to start instead.
if (!isTestRunner()) {
  throw new Error(
    'Storybook tests: isTestRunner() is false in the test browser, so every play would be skipped',
  );
}

const originalWarn = console.warn.bind(console);
console.warn = (...args: unknown[]) => {
  if (typeof args[0] === 'string' && args[0].startsWith('Lit is in dev mode')) return;
  originalWarn(...args);
};

// A story never leaves its frame: no link in a story exits the Storybook iframe.
// The canvas is an iframe: a link to another URL, a link that opens a
// new tab or targets a parent frame, and a form that submits natively all navigate it away
// from the story. `pnpm audit:stories` (rule N) refuses such an href in a story's source; this
// catches what the source cannot show: a play clicking a link a component built, or a submit
// the story forgot to prevent. The listeners sit on `window` in the bubble phase, so the
// story's and the components' own handlers have had their say first, and a navigation one of
// them prevented is fine. One nobody prevented is cancelled here, so the run goes on, and the
// test fails.
const leaks: string[] = [];

window.addEventListener('click', (e) => {
  if (e.defaultPrevented) return;
  const link = e
    .composedPath()
    .find(
      (n): n is HTMLAnchorElement | HTMLAreaElement =>
        n instanceof HTMLAnchorElement || n instanceof HTMLAreaElement,
    );
  // a `download` link saves a file and stays
  if (!link?.hasAttribute('href') || link.hasAttribute('download')) return;
  const href = (link.getAttribute('href') ?? '').trim();
  const target = link.getAttribute('target');
  e.preventDefault();
  // A #fragment stays in the story in Storybook, but this test frame cannot take even a hash
  // navigation (the runner's connection closes): cancelled, and the play goes on.
  if (href.startsWith('#') && (!target || target === '_self')) return;
  leaks.push(`a click followed <a href="${href}"${target ? ` target="${target}"` : ''}>`);
});

window.addEventListener('submit', (e) => {
  if (e.defaultPrevented) return;
  const form = e.target as HTMLFormElement;
  const method = e.submitter?.getAttribute('formmethod') ?? form.getAttribute('method');
  if (method?.toLowerCase() === 'dialog') return;
  e.preventDefault();
  leaks.push(`a <form${form.id ? ` id="${form.id}"` : ''}> submitted natively`);
});

afterEach(() => {
  if (!leaks.length) return;
  const found = leaks.splice(0);
  throw new Error(
    `The story navigated its frame away: ${found.join('; ')}. A story's links are #fragments ` +
      `(or the story prevents their click), and its forms prevent their submit and show the result.`,
  );
});
