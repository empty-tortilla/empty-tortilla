// The version switcher in Storybook's toolbar: the list the site's header has
// (apps/site/src/versions.ts), read from the same file.
//
// A deployed Storybook is served at `<site root>storybook/`: the one of the newest release.
// The one inside a release's snapshot is at `<site root>v/<version>/storybook/`, and the one
// of the default branch, while it holds changes no release has, at
// `<site root>next/storybook/`. `<site root>versions.json` lists the versions the site holds:
// scripts/site-versions.mjs writes it and documents its shape. Choosing one opens the same
// Storybook address under that version: the story being viewed and the globals are in the
// query, and the query is kept.
//
// Storybook on its own (`pnpm storybook`, a build opened by itself) has no site around it
// and no file. The switcher then lists the one version it was built from.
import { createElement as h, useEffect, useState } from 'react';
import { addons, types } from 'storybook/manager-api';
import { ActionList, Button, PopoverProvider } from 'storybook/internal/components';
import { ChevronSmallDownIcon } from '@storybook/icons';
import { version as builtVersion } from '../../../packages/core/package.json';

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
/** One line of the switcher. `path` is where its site is, under the site root. */
interface Choice {
  label: string;
  path: string;
  current: boolean;
}

/** Where the unreleased site is, under the site root. */
const NEXT_PATH = 'next/';

/**
 * Where this Storybook is served: the site root in front of `storybook/`, the version when
 * it is inside a snapshot, whether it is the unreleased site's, and the page after it
 * (nothing, or `index.html`). Nothing at all when the address has no `storybook/` folder:
 * Storybook on its own.
 */
function whereabouts(pathname: string) {
  const match = /^(.*?\/)(?:v\/(\d+\.\d+\.\d+[^/]*)\/|(next)\/)?storybook\/([^/]*)$/.exec(pathname);
  return match
    ? { siteRoot: match[1], snapshot: match[2], next: match[3] !== undefined, page: match[4] }
    : null;
}
const here = whereabouts(window.location.pathname);

const latestLabel = (version: string) => `${version} (latest)`;
/** The unreleased site has no version yet: it is named for what it is. */
const NEXT_LABEL = 'next (unstable)';
/** Said over the list while the unreleased Storybook is the one being viewed. */
const NEXT_NOTE =
  'This is the next version. It holds changes that are not released yet: they may still change, and installing from npm gives you the latest release.';

/** What the switcher lists before `versions.json` has loaded, and for good without one. */
function ownChoice(): Choice {
  if (here?.next) return { label: NEXT_LABEL, path: NEXT_PATH, current: true };
  return here?.snapshot
    ? { label: here.snapshot, path: `v/${here.snapshot}/`, current: true }
    : { label: latestLabel(builtVersion), path: '', current: true };
}

function choicesFrom(file: VersionsFile): Choice[] {
  const viewing = here?.snapshot;
  const unreleased = here?.next ?? false;
  const choices: Choice[] = [
    { label: latestLabel(file.latest.version), path: '', current: !viewing && !unreleased },
  ];
  if (file.next) choices.push({ label: NEXT_LABEL, path: file.next.path, current: unreleased });
  for (const release of file.releases) {
    // The newest release is the first line already. Its snapshot is listed only while it is
    // the one being viewed, so there is a line for where the reader is.
    if (release.version === file.latest.version && release.version !== viewing) continue;
    choices.push({
      label: release.version,
      path: release.path,
      current: release.version === viewing,
    });
  }
  // A build the file does not list still shows as itself.
  if (!choices.some((choice) => choice.current)) choices.push(ownChoice());
  return choices;
}

const isEntry = (value: unknown): value is VersionEntry =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as VersionEntry).version === 'string' &&
  typeof (value as VersionEntry).path === 'string';

/** `versions.json`, or nothing: no file (or a page in its place) is not an error. */
async function loadVersions(siteRoot: string): Promise<VersionsFile | null> {
  try {
    const response = await fetch(`${siteRoot}versions.json`);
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

/** This Storybook address under another version. Read when asked: the query follows the story. */
function sameStoryUnder(path: string): string {
  if (!here) return window.location.href;
  const { search, hash } = window.location;
  return `${here.siteRoot}${path}storybook/${here.page}${search}${hash}`;
}

/**
 * A toolbar button named after the version being viewed; it opens the list of versions, each
 * a link. Links rather than Storybook's Select: that one selects whatever option the arrow
 * keys reach, which here would load a version at every key press. In the unreleased
 * Storybook the button reads "next (unstable)", and the list opens under a line that says
 * what that means.
 */
function VersionSwitcher() {
  const [choices, setChoices] = useState<Choice[]>(() => [ownChoice()]);
  useEffect(() => {
    if (!here) return;
    let wanted = true;
    loadVersions(here.siteRoot).then((file) => {
      if (file && wanted) setChoices(choicesFrom(file));
    });
    return () => {
      wanted = false;
    };
  }, []);
  const current = choices.find((choice) => choice.current) ?? choices[0];

  return h(PopoverProvider, {
    ariaLabel: 'Versions',
    placement: 'bottom-end',
    padding: 4,
    popover: ({ onHide }: { onHide: () => void }) =>
      h(
        'div',
        null,
        here?.next &&
          h(
            'p',
            { style: { margin: 0, padding: '8px 12px 4px', maxWidth: 260, lineHeight: 1.4 } },
            NEXT_NOTE,
          ),
        h(
          ActionList,
          null,
          choices.map((choice) =>
            h(
              ActionList.Item,
              { key: choice.path, active: choice.current },
              h(
                ActionList.Link,
                {
                  ariaLabel: false,
                  href: sameStoryUnder(choice.path),
                  'aria-current': choice.current ? 'page' : undefined,
                  onClick: onHide,
                },
                h(ActionList.Text, null, choice.label),
              ),
            ),
          ),
        ),
      ),
    children: h(
      Button,
      {
        variant: 'ghost',
        size: 'small',
        padding: 'small',
        // The words on the button are a bare number: the name says what it is.
        ariaLabel: `Version: ${current.label}`,
        // A tooltip would sit where the list opens.
        disableAllTooltips: true,
      },
      current.label,
      h(ChevronSmallDownIcon),
    ),
  });
}

addons.register('empty-tortilla/version', () => {
  addons.add('empty-tortilla/version/switcher', {
    type: types.TOOLEXTRA,
    title: 'Version',
    // No `match`: the switcher is there for stories and for docs pages alike.
    render: () => h(VersionSwitcher),
  });
});
