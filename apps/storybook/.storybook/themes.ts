// The ready-made themes (css-themes.empty-tortilla.com), and where Storybook says they exist:
// a link in the toolbar (themes-link.ts, in the manager) and a notice at the top of every docs
// page (`ThemesNotice` here, which preview.ts puts in the docs container).
//
// Neither reaches a story. The canvas is the consumer's page, and the showcase on the site
// frames it as it is.
import { createElement as h, useEffect, useState } from 'react';

export const THEMES_URL = 'https://css-themes.empty-tortilla.com/';

// The site's pages show the same notice and keep its dismissal under the same key
// (apps/site/src/themes-notice.ts). A deployed Storybook is served from the site's origin, so
// a notice dismissed in one place stays away in the other.
const STORAGE_KEY = 'empty-tortilla-themes-notice';
const DISMISSED = 'dismissed';

function wasDismissed(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === DISMISSED;
  } catch {
    // Storage is blocked: the notice shows.
    return false;
  }
}

// The site's notice colours (apps/site/src/site.css: corn-soft, ink, pepper, corn), for the
// light and the dark docs page. `.sb-unstyled` on the notice keeps the docs page's own
// typography off it, so these rules are all that style it.
const STYLES = `
.et-themes-notice {
  display: flex;
  align-items: flex-start;
  gap: 4px 12px;
  margin: 0 0 24px;
  padding: 10px 10px 10px 16px;
  border-radius: 8px;
  background: #fbefc2;
  color: #1e241f;
  font-size: 15px;
  line-height: 1.5;
}
.et-themes-notice[data-dark] {
  background: #3d3312;
  color: #edebe3;
}
.et-themes-notice p {
  flex: 1;
  margin: 0;
  padding-block: 3px;
  text-wrap: pretty;
}
.et-themes-notice a {
  color: #2f6a4c;
  font-weight: 500;
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 3px;
  white-space: nowrap;
}
.et-themes-notice[data-dark] a {
  color: #86cba4;
}
.et-themes-notice-badge {
  display: inline-block;
  margin-inline-end: 4px;
  padding: 1px 8px;
  border-radius: 999px;
  background: #e9b824;
  color: #1e241f;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.04em;
  line-height: 18px;
  text-transform: uppercase;
  vertical-align: 1px;
}
.et-themes-notice button {
  display: inline-grid;
  flex: none;
  place-items: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: 6px;
  background: none;
  color: inherit;
  cursor: pointer;
}
.et-themes-notice button:hover {
  background: rgb(30 36 31 / 0.1);
}
.et-themes-notice[data-dark] button:hover {
  background: rgb(237 235 227 / 0.14);
}
.et-themes-notice a:focus-visible,
.et-themes-notice button:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}
.et-themes-notice-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
`;

/**
 * The notice at the top of a docs page. `dark` is the docs page's theme, `fontFamily` its
 * type (brand.ts). Its dismiss button puts it away for good.
 */
export function ThemesNotice({ dark, fontFamily }: { dark: boolean; fontFamily: string }) {
  const [dismissed, setDismissed] = useState(wasDismissed);
  useEffect(() => {
    // The site, or another docs page, open in another tab, dismissed it.
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY && event.newValue === DISMISSED) setDismissed(true);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);
  if (dismissed) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(STORAGE_KEY, DISMISSED);
    } catch {
      // Not kept (storage is blocked): it is still put away on this page.
    }
    setDismissed(true);
  };

  return h(
    'aside',
    {
      className: 'et-themes-notice sb-unstyled',
      'aria-label': 'Ready-made themes',
      'data-dark': dark ? '' : undefined,
      style: { fontFamily },
    },
    h('style', null, STYLES),
    h(
      'p',
      null,
      h('span', { className: 'et-themes-notice-badge' }, 'New'),
      ' Ready-made fillings: CSS themes for every component, each in light and dark, to use as they are or as the start of your own. ',
      h(
        'a',
        { href: THEMES_URL, target: '_blank', rel: 'noopener' },
        'Browse the themes',
        h('span', { className: 'et-themes-notice-hidden' }, ' (opens in a new tab)'),
      ),
    ),
    h(
      'button',
      { type: 'button', 'aria-label': 'Dismiss the notice about themes', onClick: dismiss },
      h(
        'svg',
        {
          viewBox: '0 0 16 16',
          width: 16,
          height: 16,
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.5,
          strokeLinecap: 'round',
          'aria-hidden': true,
          focusable: 'false',
        },
        h('path', { d: 'M4 4l8 8M12 4l-8 8' }),
      ),
    ),
  );
}
