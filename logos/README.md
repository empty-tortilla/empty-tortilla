# Logos

The empty-tortilla logo: a tortilla with one edge folded over, corn side up.

Every file here is written by `pnpm logos` (`scripts/build-logos.mjs`). To change the drawing,
a colour or a size, change the script and run it again; do not edit the files.

## Which file

| Drawing       | What it is                             | Follows the viewer | Light background           | Dark background           |
| ------------- | -------------------------------------- | ------------------ | -------------------------- | ------------------------- |
| `mark`        | The tortilla alone                     | `mark.svg`         | `mark-on-light.svg`        | `mark-on-dark.svg`        |
| `logo`        | The tortilla and the name, on one line | `logo.svg`         | `logo-on-light.svg`        | `logo-on-dark.svg`        |
| `logo-square` | The tortilla above the name, square    | `logo-square.svg`  | `logo-square-on-light.svg` | `logo-square-on-dark.svg` |
| `avatar`      | The mark on a square of its own        |                    | `avatar-light.svg`         | `avatar-dark.svg`         |
| `tile`        | The square logo on a square of its own |                    | `tile-light.svg`           | `tile-dark.svg`           |

- **Follows the viewer**: one file that is dark ink in light mode and light in dark mode
  (`prefers-color-scheme`). Right for a favicon (`mark.svg` is the favicon of the site and of
  Storybook) and for a page that follows the system setting.
- **Light / dark background**: fixed colours and no background, for a page whose colour you know.
  On a dark background the light round and the corn are kept apart by a seam that lets the
  background through.
- **`avatar` and `tile`** bring their own background, so they look the same wherever they are
  put. The avatar's round stays whole when the picture is cropped to a circle.

## PNG

`png/` holds every fixed-colour file at several sizes. The number in the name is the height in
pixels; all but `logo` are square.

| Files                                   | Heights                                         | Background  |
| --------------------------------------- | ----------------------------------------------- | ----------- |
| `mark-on-light-*`, `mark-on-dark-*`     | 16, 32, 48, 64, 128, 256, 512, 1024             | transparent |
| `logo-on-light-*`, `logo-on-dark-*`     | 32, 64, 128, 256, 512 (about 6.3 times as wide) | transparent |
| `logo-square-on-light-*`, `…-on-dark-*` | 128, 256, 512, 1024                             | transparent |
| `avatar-light-*`, `avatar-dark-*`       | 256, 512, 1024                                  | its own     |
| `tile-light-*`, `tile-dark-*`           | 256, 512, 1024                                  | its own     |

Prefer the SVG wherever one is accepted. The name is hard to read when the logo is under about
20 pixels high or the square logo under about 120: use the mark below that.

## Where

- **A profile picture** (a GitHub organisation, an npm account through Gravatar, a social
  account): `png/avatar-light-512.png` or `png/avatar-dark-512.png`.
- **A README on GitHub**, which has a light and a dark theme of its own:

  ```html
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="logos/logo-on-dark.svg" />
    <img src="logos/logo-on-light.svg" alt="empty-tortilla" height="48" />
  </picture>
  ```

- **A README shown anywhere else** (a package's page on npm, a documentation site): the same
  files by their full URL, since a path inside the repository means nothing there. Where the
  page is always light, `logo-on-light` alone.
- **A square slot that should carry the name** (a directory listing, a card, a slide):
  `logo-square-on-light` or `-on-dark` on a page of yours, `tile-light` or `tile-dark` anywhere
  else.

## Colours

| Name         | Value     | Where                                         |
| ------------ | --------- | --------------------------------------------- |
| Ink          | `#1e241f` | The round and the name on a light background  |
| Corn         | `#e9b824` | The folded edge, on any background            |
| Ink, on dark | `#edebe3` | The round and the name on a dark background   |
| Flour        | `#f3f2ec` | The square of `avatar-light` and `tile-light` |
| Flour, dark  | `#151916` | The square of `avatar-dark` and `tile-dark`   |

## The name

The name is set in [Bricolage Grotesque](https://github.com/ateliertriay/bricolage) (SIL Open
Font License 1.1), weight 700, as in the site's header. In these files the letters are outlines,
so nothing needs the font to show them.
