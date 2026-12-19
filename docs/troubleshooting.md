# Troubleshooting

## Storybook tests: Playwright browser missing

If Storybook interaction tests (`pnpm --filter @empty-tortilla/storybook test`) fail with:

```
Executable doesn't exist at ~/.cache/ms-playwright/chromium_headless_shell-XXXX/...
```

(The path is Linux's; the cause is the same on any system.) Install the browser from the Storybook workspace, so that it matches the Playwright version Storybook resolves. That version can move apart from the e2e suite's after a dependency update, and an install that skipped scripts never ran the root `postinstall`:

```bash
pnpm --filter @empty-tortilla/storybook exec playwright install chromium
```

## Linux — WebKit does not start

On a distribution other than Ubuntu, `--project=webkit` and `--project=mobile-safari` fail at launch with missing libraries (`libicudata.so.74`, `libxml2.so.2`, `libflite.so.1`, and on some systems `libwoff2dec.so.1.0.2`). Run them through the wrapper, which fetches those libraries into `~/.cache/empty-tortilla/webkit-host` without installing anything:

```bash
pnpm test:e2e:webkit
```

## Screenshots differ on my machine

They are expected to: baselines are made in Playwright's Docker image, and local fonts differ from it. That is why `pnpm test:e2e` skips screenshot assertions. Compare them in the image instead (Docker must be running):

```bash
pnpm test:screenshots
```
