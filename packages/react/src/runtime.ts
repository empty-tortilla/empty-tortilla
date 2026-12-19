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

type StencilProps<I extends HTMLElement, E extends EventNames> = Omit<
  React.HTMLAttributes<I>,
  keyof E
> &
  Partial<{
    [K in keyof E]: E[K] extends EventName<infer T> ? (event: T) => void : (event: Event) => void;
  }> &
  Partial<Omit<I, keyof HTMLElement>> &
  React.RefAttributes<I>;

export type StencilReactComponent<
  I extends HTMLElement,
  E extends EventNames = {},
> = React.FunctionComponent<StencilProps<I, E>>;

/** Defines the custom element, then creates the React component for its tag. */
export const createComponent = <I extends HTMLElement, E extends EventNames = {}>({
  defineCustomElement,
  tagName,
  transformTag,
  ...options
}: Options<I, E> & {
  defineCustomElement: () => void;
  transformTag?: (tagName: string) => string;
}): StencilReactComponent<I, E> => {
  if (typeof defineCustomElement !== 'undefined') defineCustomElement();
  return createLitComponent<I, E>({
    ...options,
    tagName: transformTag ? transformTag(tagName) : tagName,
  }) as unknown as StencilReactComponent<I, E>;
};
