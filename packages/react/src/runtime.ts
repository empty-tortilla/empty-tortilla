/**
 * The wrappers' runtime: `createComponent` from `@stencil/react-output-target/runtime`, kept
 * here so an app does not install the output target, which is a build tool (it depends on
 * ts-morph and TypeScript, and on the Stencil compiler as a peer). The generated wrappers
 * import `@stencil/react-output-target/runtime`; `scripts/use-local-runtime.mjs` points the
 * built files at this module instead.
 */
import type React from 'react';
import { createComponent as createLitComponent, type EventName, type Options } from '@lit/react';

export type { EventName, Options };

type EventNames = Record<string, EventName | string>;

/**
 * `C` is the component's own props (`Components.EmptyTortillaButton` from the core package),
 * which the generated wrappers pass; `R` names the required ones. Without `C` the props are
 * read off the element class, as the wrappers of older output targets had them.
 */
type StencilProps<I extends HTMLElement, E extends EventNames, C, R extends keyof C = never> = Omit<
  React.HTMLAttributes<I>,
  keyof E
> &
  Partial<{
    [K in keyof E]: E[K] extends EventName<infer T> ? (event: T) => void : (event: Event) => void;
  }> &
  Required<Pick<C, R>> &
  Partial<Omit<C, R>> &
  React.RefAttributes<I>;

export type StencilReactComponent<
  I extends HTMLElement,
  E extends EventNames = {},
  C = Omit<I, keyof HTMLElement>,
  R extends keyof C = never,
> = React.FunctionComponent<StencilProps<I, E, C, R>>;

/** Defines the custom element, then creates the React component for its tag. */
export const createComponent = <
  I extends HTMLElement,
  E extends EventNames = {},
  C = Omit<I, keyof HTMLElement>,
  R extends keyof C = never,
>({
  defineCustomElement,
  tagName,
  transformTag,
  ...options
}: Options<I, E> & {
  defineCustomElement: () => void;
  transformTag?: (tagName: string) => string;
}): StencilReactComponent<I, E, C, R> => {
  if (typeof defineCustomElement !== 'undefined') defineCustomElement();
  return createLitComponent<I, E>({
    ...options,
    tagName: transformTag ? transformTag(tagName) : tagName,
  }) as unknown as StencilReactComponent<I, E, C, R>;
};
