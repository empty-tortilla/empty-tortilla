/**
 * Stencil components type aria props (e.g. `ariaLabel`) as `string | undefined`,
 * while the TypeScript DOM lib types them as `string | null` on HTMLElement/ARIAMixin.
 * This declaration widens the HTMLElement property so the `T extends HTMLElement`
 * constraint in the Stencil React output target's `createComponent<T>` is satisfied.
 */
export {};

declare global {
  // Widen ARIA-related properties that the DOM lib types as `string | null`
  // but Stencil components expose as `string | undefined` (optional props).
  interface HTMLElement {
    ariaLabel?: string | null;
  }
  interface Element {
    role?: string | null;
  }
}
