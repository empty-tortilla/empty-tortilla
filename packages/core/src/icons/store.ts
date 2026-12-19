/**
 * The page's icon registry: every icon `registerIcons()` added, and the remote loader
 * `enableRemoteIcons()` installs. `empty-tortilla-icon` reads from it.
 *
 * It lives on the global object under a `Symbol.for` key, so every copy of this module on a
 * page shares one registry: the `@empty-tortilla/core/icons` entry an app imports, the
 * per-component build and the lazy-loaded build each carry their own copy.
 */

/** One icon, in Iconify's `IconifyIcon` shape. `body` is the SVG markup inside `<svg>`. */
export interface IconData {
  body: string;
  width?: number;
  height?: number;
  left?: number;
  top?: number;
  /** Quarter turns clockwise (0 to 3). */
  rotate?: number;
  hFlip?: boolean;
  vFlip?: boolean;
}

/** An alias in an icon set: another icon's body, optionally turned or flipped. */
export interface IconAlias extends Partial<Omit<IconData, 'body'>> {
  parent: string;
}

/**
 * An icon set, in Iconify's `IconifyJSON` shape: what `@iconify-json/<set>` exports as `icons`
 * (or its `icons.json`), and what the Iconify API returns.
 */
export interface IconSet {
  prefix: string;
  icons: Record<string, IconData>;
  aliases?: Record<string, IconAlias>;
  width?: number;
  height?: number;
  left?: number;
  top?: number;
  /** Names the API reported as unknown. */
  not_found?: string[];
}

/** An icon with every default filled in, ready to draw. */
export interface ResolvedIcon {
  body: string;
  width: number;
  height: number;
  left: number;
  top: number;
  rotate: number;
  hFlip: boolean;
  vFlip: boolean;
}

/** What `enableRemoteIcons()` installs. */
export interface RemoteLoader {
  /** Whether the remote host may be asked for this prefix (its licence is vetted). */
  supports(prefix: string): boolean;
  /** Fetches the icon and registers it, or marks it as not found. */
  load(name: string): void;
}

interface Store {
  icons: Map<string, ResolvedIcon>;
  /** Names the remote host does not have, or failed to send. */
  failed: Set<string>;
  /** Names a remote fetch is in flight for. */
  pending: Set<string>;
  listeners: Set<() => void>;
  remote?: RemoteLoader;
  /** Names already warned about, so each warning shows once per page. */
  warned: Set<string>;
  notifyQueued: boolean;
}

const KEY = Symbol.for('empty-tortilla.icons');

export function iconStore(): Store {
  const scope = globalThis as typeof globalThis & { [KEY]?: Store };
  return (scope[KEY] ??= {
    icons: new Map(),
    failed: new Set(),
    pending: new Set(),
    listeners: new Set(),
    warned: new Set(),
    notifyQueued: false,
  });
}

/** The registered icon for `"prefix:name"`, if any. */
export function lookupIcon(name: string): ResolvedIcon | undefined {
  return iconStore().icons.get(name);
}

/** Calls `fn` (once per batch) whenever icons are added or a remote fetch settles. */
export function onIconsChange(fn: () => void): () => void {
  const { listeners } = iconStore();
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Tells every listener, once per microtask, however many sets were added in it. */
export function notifyIconsChanged(): void {
  const store = iconStore();
  if (store.notifyQueued) return;
  store.notifyQueued = true;
  queueMicrotask(() => {
    store.notifyQueued = false;
    for (const fn of [...store.listeners]) fn();
  });
}

const num = (value: unknown, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

/**
 * Adds a set's icons and aliases to the registry, each with its defaults filled in. Anything
 * that is not an icon (no string `body`, an alias with no parent, an alias loop) is skipped.
 * `only` limits it to those names (and the parents their aliases need). Returns the names added.
 */
export function addIconSet(set: IconSet, only?: ReadonlySet<string>): string[] {
  const { icons } = iconStore();
  const base = {
    width: num(set.width, 16),
    height: num(set.height, 16),
    left: num(set.left, 0),
    top: num(set.top, 0),
  };
  const ownIcons = set.icons && typeof set.icons === 'object' ? set.icons : {};
  const aliases = set.aliases && typeof set.aliases === 'object' ? set.aliases : {};
  const added: string[] = [];

  const resolve = (name: string, depth: number): ResolvedIcon | undefined => {
    if (depth > 8) return undefined;
    const icon = Object.prototype.hasOwnProperty.call(ownIcons, name) ? ownIcons[name] : undefined;
    if (icon && typeof icon.body === 'string') {
      return {
        body: icon.body,
        width: num(icon.width, base.width),
        height: num(icon.height, base.height),
        left: num(icon.left, base.left),
        top: num(icon.top, base.top),
        rotate: num(icon.rotate, 0),
        hFlip: !!icon.hFlip,
        vFlip: !!icon.vFlip,
      };
    }
    const alias = Object.prototype.hasOwnProperty.call(aliases, name) ? aliases[name] : undefined;
    if (!alias || typeof alias.parent !== 'string') return undefined;
    const parent = resolve(alias.parent, depth + 1);
    if (!parent) return undefined;
    return {
      body: parent.body,
      width: num(alias.width, parent.width),
      height: num(alias.height, parent.height),
      left: num(alias.left, parent.left),
      top: num(alias.top, parent.top),
      rotate: parent.rotate + num(alias.rotate, 0),
      hFlip: parent.hFlip !== !!alias.hFlip,
      vFlip: parent.vFlip !== !!alias.vFlip,
    };
  };

  for (const name of [...Object.keys(ownIcons), ...Object.keys(aliases)]) {
    if (only && !only.has(name)) continue;
    const icon = resolve(name, 0);
    if (!icon) continue;
    icons.set(`${set.prefix}:${name}`, icon);
    added.push(name);
  }
  return added;
}
