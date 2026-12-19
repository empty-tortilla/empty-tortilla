# Security Policy

## Supported Versions

Only the latest release receives security fixes.

| Version        | Supported |
| -------------- | --------- |
| latest release | ✅        |
| older releases | ❌        |

## Scope

empty-tortilla is a headless UI component library. It runs entirely in the browser and has no server-side code or backend. It makes no network request of its own, with two exceptions the consumer controls: a component given an image URL loads it, and icons that are not registered are fetched from an Iconify API host only after `enableRemoteIcons()` is called (off by default, see [`docs/icons.md`](./docs/icons.md)). The attack surface is limited to:

- DOM manipulation via custom elements
- Event handling within the component tree
- HTML and URLs passed to a component: `empty-tortilla-rich-text` and `empty-tortilla-chat-composer` clean the HTML they are given, and link-rendering components (`link`, `breadcrumb-item`, `menu-item`) render only relative, `http:`, `https:`, `mailto:` and `tel:` URLs
- Icon bodies fetched after `enableRemoteIcons()`, which are cleaned before they are drawn
- Content slotted into a component: it is the consumer's own markup and is not cleaned

## Reporting a Vulnerability

**Please do not file public issues for vulnerabilities.** Public disclosure before a fix is released puts every consumer of this library at risk.

Report privately via either channel:

1. **GitHub Private Vulnerability Reporting** (preferred) — open the repository's **Security** tab and click **Report a vulnerability**. This creates a confidential thread with the maintainers.
2. **Email** — `security@eiilo.com`. Use subject line `[empty-tortilla] <summary>`.

Include in your report:

- A description of the vulnerability
- Steps to reproduce (a minimal repro, PoC, or failing test is ideal)
- The potential impact and affected component(s) / version(s)
- Any suggested fix (optional)

We will acknowledge receipt within 7 days, share an assessment within 14 days, and aim to release a fix within 30 days of confirmation. We will credit reporters in the release notes unless anonymity is requested.

Please hold public disclosure until the fix has shipped.
