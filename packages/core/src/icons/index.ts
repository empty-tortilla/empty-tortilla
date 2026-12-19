/**
 * `@empty-tortilla/core/icons`: the icons `empty-tortilla-icon` draws.
 *
 * Icons come from the sets the app registers (`registerIcons`). Fetching from an Iconify API
 * host is opt-in (`enableRemoteIcons`). Importing this module registers nothing by itself.
 */
export { registerIcons } from './register.js';
export { enableRemoteIcons, disableRemoteIcons, type RemoteIconsOptions } from './remote.js';
export type { IconData, IconAlias, IconSet } from './store.js';
