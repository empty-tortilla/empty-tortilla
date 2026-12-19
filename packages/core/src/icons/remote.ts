import { FREE_ICON_SET_PREFIXES } from '../components/display/icon/free-icon-set-prefixes.js';
import { addIconSet, iconStore, notifyIconsChanged, type IconSet } from './store.js';

export interface RemoteIconsOptions {
  /**
   * The Iconify API host to fetch from: Iconify's public one by default, or your own mirror.
   * Only this one host is asked; there is no fallback to other hosts.
   */
  endpoint?: string;
}

const DEFAULT_ENDPOINT = 'https://api.iconify.design';
/** Iconify's own rule for prefixes and names: lowercase words joined by `-`. */
const PART = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Opts in to fetching icons that are not registered from an Iconify API host, the first
 * time each one is shown. Off by default: without this call, an icon that is not registered
 * draws nothing.
 *
 * Only sets on the library's licence allowlist (free to use, no attribution) are fetched.
 * Requests are batched per set, send no cookies and no `Referer`, and each body is cleaned
 * before it is drawn. Every visitor's browser still contacts the host, so prefer
 * `registerIcons()`; see the icons guide for the Content Security Policy this needs.
 */
export function enableRemoteIcons(options: RemoteIconsOptions = {}): void {
  const endpoint = (options.endpoint ?? DEFAULT_ENDPOINT).replace(/\/+$/, '');
  const store = iconStore();
  const queued = new Map<string, Set<string>>();
  let scheduled = false;

  const flush = () => {
    scheduled = false;
    const batches = [...queued];
    queued.clear();
    // Sorted, so the same icons always make the same URL (and hit the same cache entry).
    for (const [prefix, names] of batches) void fetchBatch(endpoint, prefix, [...names].sort());
  };

  store.remote = {
    supports: (prefix) => FREE_ICON_SET_PREFIXES.has(prefix),
    load(name) {
      const i = name.indexOf(':');
      const prefix = name.slice(0, i);
      const icon = name.slice(i + 1);
      if (store.pending.has(name) || store.failed.has(name) || store.icons.has(name)) return;
      if (i < 1 || !PART.test(prefix) || !PART.test(icon) || !FREE_ICON_SET_PREFIXES.has(prefix)) {
        store.failed.add(name);
        notifyIconsChanged();
        return;
      }
      store.pending.add(name);
      let names = queued.get(prefix);
      if (!names) queued.set(prefix, (names = new Set()));
      names.add(icon);
      if (!scheduled) {
        scheduled = true;
        // A task, not a microtask: icons that render in the same frame share one request.
        setTimeout(flush, 0);
      }
    },
  };
  notifyIconsChanged();
}

/** Turns remote fetching back off. Icons already fetched stay registered. */
export function disableRemoteIcons(): void {
  iconStore().remote = undefined;
  notifyIconsChanged();
}

async function fetchBatch(endpoint: string, prefix: string, names: string[]): Promise<void> {
  const store = iconStore();
  const wanted = new Set(names);
  try {
    // At most 100 names per request: the API's own limit on the URL.
    for (let i = 0; i < names.length; i += 100) {
      const chunk = names.slice(i, i + 100);
      const url = `${endpoint}/${prefix}.json?icons=${chunk.map(encodeURIComponent).join(',')}`;
      const response = await fetch(url, {
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        mode: 'cors',
      });
      if (!response.ok) continue;
      const set = (await response.json()) as IconSet;
      if (!set || typeof set !== 'object' || set.prefix !== prefix || typeof set.icons !== 'object')
        continue;
      addIconSet(set, wanted);
    }
  } catch {
    // Offline, blocked by a policy, or not JSON: those icons stay empty.
  }
  for (const name of names) {
    const full = `${prefix}:${name}`;
    store.pending.delete(full);
    if (!store.icons.has(full)) store.failed.add(full);
  }
  notifyIconsChanged();
}
