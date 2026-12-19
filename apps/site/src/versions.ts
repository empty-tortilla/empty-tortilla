// The version picker in the header of both pages and, anywhere but on the latest site, the
// notice under the header that says which version this is.
//
// The latest site is at the site root: the site of the newest release. Each release keeps a
// full copy of the site as it was (its components, API tables and Storybook) under
// `v/<version>/`. While the default branch holds changes no release has, its site is under
// `next/`. `versions.json` at the root lists them all: scripts/site-versions.mjs writes it
// and documents its shape. The picker is in the page from the start with this build's own
// version, so it is there with no file too (the dev server, a preview of one build); the
// other versions join it when the file has loaded.
import '@empty-tortilla/core/components/empty-tortilla-select.js';
import '@empty-tortilla/core/components/empty-tortilla-link.js';

interface VersionEntry {
  version: string;
  /** Relative to the site root: `''` for the latest site, `v/<version>/` for a snapshot. */
  path: string;
}
interface VersionsFile {
  latest: VersionEntry;
  /** The unreleased site, there only while the default branch is ahead of the latest release. */
  next?: { path: string };
  releases: VersionEntry[];
}
/** One line of the picker: where it leads, and what the select calls it. */
interface Choice {
  value: string;
  label: string;
  base: string;
}

const base = import.meta.env.BASE_URL;
const rootBase = __SITE_ROOT__;
/** Where the unreleased site is, under the root. */
const NEXT_PATH = 'next/';
/**
 * The latest site is the root itself. The unreleased site is built under `next/` of it, and a
 * snapshot under `v/<version>/`.
 */
const next = base === rootBase + NEXT_PATH;
const snapshot = base !== rootBase && !next;
// The select's values for the latest site and the unreleased one. No version is spelled like
// these, and neither is empty: an empty value is the select's "nothing chosen".
const LATEST = 'latest';
const NEXT = 'next';
const current = next ? NEXT : snapshot ? __SITE_VERSION__ : LATEST;

const latestLabel = (version: string) => `${version} (latest)`;
/** The unreleased site has no version yet: it is named for what it is. */
const NEXT_LABEL = 'next (unstable)';

/** The same page under another base: the rest of the path, the query and the hash are kept. */
function samePageUnder(target: string): string {
  const { pathname, search, hash } = location;
  const rest = pathname.startsWith(base) ? pathname.slice(base.length) : '';
  return target + rest + search + hash;
}

/** What the picker lists before `versions.json` has loaded, and for good without one. */
function ownChoice(): Choice {
  if (next) return { value: NEXT, label: NEXT_LABEL, base };
  return snapshot
    ? { value: current, label: __SITE_VERSION__, base }
    : { value: LATEST, label: latestLabel(__SITE_VERSION__), base: rootBase };
}

function choicesFrom(file: VersionsFile): Choice[] {
  const choices: Choice[] = [
    { value: LATEST, label: latestLabel(file.latest.version), base: rootBase },
  ];
  if (file.next) choices.push({ value: NEXT, label: NEXT_LABEL, base: rootBase + file.next.path });
  for (const release of file.releases) {
    // The newest release is the first line already. Its snapshot is listed only while it is
    // the page being viewed, so the select has a line for where the reader is.
    if (release.version === file.latest.version && release.version !== current) continue;
    choices.push({ value: release.version, label: release.version, base: rootBase + release.path });
  }
  // A build the file does not list (a preview of one build) still shows as itself.
  if (!choices.some((choice) => choice.value === current)) choices.push(ownChoice());
  return choices;
}

const isEntry = (value: unknown): value is VersionEntry =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as VersionEntry).version === 'string' &&
  typeof (value as VersionEntry).path === 'string';

/**
 * `versions.json`, or nothing: there is no file in development (the dev server answers with
 * the page itself, which is not JSON) and none beside a build that was not assembled for
 * deployment. Neither is an error; the picker keeps this build's version.
 */
async function loadVersions(): Promise<VersionsFile | null> {
  try {
    const response = await fetch(`${rootBase}versions.json`);
    if (!response.ok) return null;
    const file: unknown = await response.json();
    const { latest, next, releases } = (file ?? {}) as Partial<VersionsFile>;
    if (!isEntry(latest) || !Array.isArray(releases) || !releases.every(isEntry)) return null;
    const unreleased = typeof next?.path === 'string' ? { next: { path: next.path } } : {};
    return { latest, ...unreleased, releases };
  } catch {
    return null;
  }
}

// ── The picker: an empty-tortilla-select in the header's links, with the component's own
// list (`native="false"` in the pages): the arrow keys move through it and Enter or a click
// picks, where a native select would pick, and so load a version, at every arrow key. Its
// value is the page being viewed, and choosing another line loads the same page of that
// version.
const picker = document.getElementById('version') as (HTMLElement & { value?: string }) | null;
let choices = [ownChoice()];

function fillPicker() {
  if (!picker) return;
  // The select reads its <option> children, and again whenever they change.
  for (const option of picker.querySelectorAll('option')) option.remove();
  for (const choice of choices) {
    const option = document.createElement('option');
    option.value = choice.value;
    option.textContent = choice.label;
    option.selected = choice.value === current;
    picker.append(option);
  }
  picker.value = current;
}

picker?.addEventListener('emptyTortillaSelectChange', (event) => {
  // The select keeps showing the page being viewed: the pick is refused and the page it names
  // is loaded instead. Coming back (the Back button restores this page as it was) then finds
  // the select on this page's version, not on the one that was picked.
  event.preventDefault();
  const picked = (event as CustomEvent<string>).detail;
  const choice = choices.find(({ value }) => value === picked);
  if (choice && choice.value !== current) location.assign(samePageUnder(choice.base));
});
fillPicker();

loadVersions().then((file) => {
  if (!file) return;
  choices = choicesFrom(file);
  fillPicker();
});

// ── Anything but the latest site says what it is, under the header: an empty-tortilla-alert
// (not announced: it is part of the page as it loads, not news), with a link to the same page
// of the latest site. A snapshot names its version. The unreleased site wears a badge and
// says what "not released" means for the reader: it can still change, and it is not what an
// install gives.
if (snapshot || next) {
  void import('@empty-tortilla/core/components/empty-tortilla-alert.js');
  const notice = document.createElement('aside');
  notice.className = 'version-notice';
  notice.setAttribute('aria-label', 'Version notice');
  const alert = document.createElement('empty-tortilla-alert');
  alert.setAttribute('live', 'off');
  alert.setAttribute('outer-class', 'version-alert');
  const text = document.createElement('span');
  text.slot = 'description';
  if (next) {
    void import('@empty-tortilla/core/components/empty-tortilla-badge.js');
    const badge = document.createElement('empty-tortilla-badge');
    badge.setAttribute('label', 'Unstable');
    badge.setAttribute('outer-class', 'version-badge');
    text.append(
      badge,
      ' You are viewing the next version. It holds changes that are not released yet: they may still change, and installing from npm gives you the latest release.',
    );
  } else {
    text.textContent = `You are viewing version ${__SITE_VERSION__}.`;
  }
  const link = document.createElement('empty-tortilla-link') as HTMLElement & { href?: string };
  link.slot = 'actions';
  link.setAttribute('label', next ? 'Go to the latest release' : 'Go to the latest version');
  // The showcase changes its address as the reader moves between components, with no event
  // to hear. So the link is pointed at the page as it is when the reader reaches for it,
  // which comes before any way of following it (a click, a new tab, a copied address).
  const aim = () => {
    link.href = samePageUnder(rootBase);
  };
  for (const type of ['pointerenter', 'pointerdown', 'focusin']) link.addEventListener(type, aim);
  aim();
  alert.append(text, link);
  notice.append(alert);
  document.querySelector('.top')?.after(notice);
}
