import { addIconSet, iconStore, notifyIconsChanged, type IconData, type IconSet } from './store.js';

/**
 * Makes icons available to every `empty-tortilla-icon` on the page. Call it once, at start-up,
 * for each set the app uses; icons already on the page update when their set arrives.
 *
 * Pass either a whole Iconify set (`IconifyJSON`, as `@iconify-json/<set>` exports it), or
 * single icons keyed by their full name (`IconifyIcon` data, as `@iconify-icons/<set>/<name>`
 * exports it):
 *
 * ```ts
 * import { registerIcons } from '@empty-tortilla/core/icons';
 * import { icons as lucide } from '@iconify-json/lucide';
 * import eyeOff from '@iconify-icons/lucide/eye-off';
 *
 * registerIcons(lucide);
 * registerIcons({ 'lucide:eye-off': eyeOff });
 * ```
 *
 * Every body is cleaned before it is drawn (see `empty-tortilla-icon`), whatever its source.
 */
export function registerIcons(source: IconSet | Record<string, IconData>): void {
  const { failed } = iconStore();
  if (isIconSet(source)) {
    for (const name of addIconSet(source)) failed.delete(`${source.prefix}:${name}`);
  } else {
    for (const [full, icon] of Object.entries(source ?? {})) {
      const i = full.indexOf(':');
      if (i < 1 || !icon || typeof icon.body !== 'string') continue;
      const prefix = full.slice(0, i);
      const name = full.slice(i + 1);
      addIconSet({ prefix, icons: { [name]: icon } });
      failed.delete(full);
    }
  }
  notifyIconsChanged();
}

function isIconSet(source: unknown): source is IconSet {
  const set = source as IconSet | null;
  return (
    !!set &&
    typeof set === 'object' &&
    typeof set.prefix === 'string' &&
    !!set.icons &&
    typeof set.icons === 'object'
  );
}
