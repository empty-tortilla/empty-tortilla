# Icons

`empty-tortilla-icon` draws an icon from a set your app registers, as an inline `<svg>`. By
default it fetches nothing: the icons ship in your bundle. Fetching from an Iconify API host is
something you opt in to.

Icons use [Iconify](https://iconify.design/) names and data: `icon="lucide:star"` is the
`star` icon of the `lucide` set.

## Register the icons you use

Call `registerIcons()` once, at start-up, before or after the first icon renders. An icon on
the page draws as soon as its set is registered.

A whole set, from an `@iconify-json/<set>` package:

```ts
import { registerIcons } from '@empty-tortilla/core/icons';
import { icons as lucide } from '@iconify-json/lucide';

registerIcons(lucide);
```

A whole set is the simplest choice for an app that uses many icons, but your bundle carries all
of it (Lucide is about 700 kB of JSON before compression). To ship only the icons you use,
register single icons from an `@iconify-icons/<set>` package, one module per icon:

```ts
import { registerIcons } from '@empty-tortilla/core/icons';
import eye from '@iconify-icons/lucide/eye';
import eyeOff from '@iconify-icons/lucide/eye-off';

registerIcons({ 'lucide:eye': eye, 'lucide:eye-off': eyeOff });
```

Your own artwork works the same way: pick a prefix and give each icon its SVG body.

```ts
registerIcons({
  prefix: 'acme',
  width: 24,
  height: 24,
  icons: { logo: { body: '<path fill="currentColor" d="…"/>' } },
});
```

Importing `empty-tortilla-icon` does not pull in any icon set, and importing
`@empty-tortilla/core/icons` registers nothing by itself.

An icon that is not registered draws an empty `1em` box with `data-state="missing"`, and the
console names it once.

## Licences

You choose the sets you register, so their licences are yours to check. Iconify lists each
set's licence, and every `@iconify-json` package carries it in `info.json`. Sets under
MIT, ISC, Apache-2.0, BSD, CC0 or OFL need no credit. Sets under CC-BY need a credit line
where the icons are shown.

This repository checks its own: `pnpm audit:licenses` fails if a dependency of a published
package, or an icon set the site or Storybook bundles, has a licence that is not on its
allowlist. The site and Storybook register Lucide (ISC), the Iconify "logos" set (CC0-1.0) and
one Material Design Icons icon (Apache-2.0), and fetch nothing.

## What is drawn

Every body is cleaned before it is drawn, whether it was registered or fetched. The markup is
never given to `innerHTML`: a small parser reads it and the component builds each element.

- Kept: shapes, groups, gradients, patterns, clip paths, masks, markers, filters, text and
  animation.
- Dropped with everything inside: `script`, `style`, `foreignObject`, `a`, `image`, `iframe`
  and any element not on that list.
- Dropped attributes: event handlers (`onload`, `onclick` and so on), namespace declarations,
  an `href` that is not a `#fragment`, and any value with a `url()` that points outside the
  icon. A `style` attribute is set one property at a time.
- Dropped animations: any that target an event handler or a link.
- Ids are made unique per icon on the page, so two copies of an icon with a gradient do not
  share one.

## Remote mode (opt-in)

`enableRemoteIcons()` fetches an icon that is not registered from an Iconify API host the
first time it is shown:

```ts
import { enableRemoteIcons } from '@empty-tortilla/core/icons';

enableRemoteIcons(); // https://api.iconify.design
enableRemoteIcons({ endpoint: 'https://icons.example.com' }); // your own mirror
```

- Only one host is asked; there is no fallback to other hosts.
- Only sets that are free to use with no credit are fetched: the allowlist in
  [`free-icon-sets.ts`](../packages/core/src/components/display/icon/free-icon-sets.ts) (MIT,
  Apache-2.0, CC0-1.0, ISC, BSD, 0BSD, Unlicense, OFL-1.1). An icon from any other set draws
  nothing, with `data-state="unsupported"` and a console error. Register such a set yourself
  if its licence suits you.
- Icons shown in the same frame share one request per set. Requests send no cookies and no
  `Referer`.
- `disableRemoteIcons()` turns it off again.

Think twice before you turn it on:

- **Privacy.** Every visitor's browser contacts the host, which sees their IP address. Under
  the GDPR that is personal data sent to a third party; courts have ruled against sites that
  load Google Fonts this way. A mirror on your own domain avoids it.
- **Supply chain.** The host decides what each icon looks like. Cleaning means a hostile body
  cannot run script, but it can still draw something misleading.
- **Availability.** An icon whose request fails stays empty for the rest of the page's life.

## Content Security Policy

Bundled icons need nothing in your policy: no `connect-src`, no `style-src` entry (sizes and
colours are set through CSSOM, which `style-src` does not cover) and no Trusted Types policy
(no `innerHTML`).

Remote mode needs the one host it fetches from, and nothing else:

```
connect-src 'self' https://api.iconify.design;
```

With your own mirror, list that host instead.
