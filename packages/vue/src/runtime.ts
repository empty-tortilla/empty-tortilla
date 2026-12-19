/**
 * The wrappers' runtime: `defineContainer` from `@stencil/vue-output-target/runtime` (0.13.1),
 * kept here so an app does not install the output target. It is a build tool, and its type
 * declarations import `vue-router`: an app without a router that checks its dependencies' types
 * (`skipLibCheck: false`) fails on a module it never asked for. The Stencil build writes the
 * generated wrappers with an import of this module (`vueOutputTarget` in
 * packages/core/stencil.config.ts).
 *
 * Kept from upstream, unchanged in behaviour: the custom element is defined on import, props
 * reach the element as properties, its events are re-emitted, `v-model` (`modelValue` and
 * `update:modelValue`), the classes the element sets on itself survive a re-render, and
 * `transformTag`.
 *
 * Left out: the `routerLink` prop and its click handler (Ionic's `navManager` integration, the
 * reason for the `vue-router` types: no component here navigates), and
 * `defineStencilSSRComponent` (it needs a Stencil hydrate module, which this library does not
 * build).
 *
 * Changed, one thing: upstream passes a prop whose name starts with `aria` to the element even
 * when the app did not set it, and its value is then the "not set" marker, a symbol. A Stencil
 * string prop turns that into text, so every wrapper rendered `aria-label="Symbol()"` (and
 * `aria-labelledby`, `aria-describedby`) unless the app set them. Here a prop that is not set
 * is not passed, whatever its name.
 *
 * Upstream: https://github.com/stenciljs/output-targets, packages/vue. Its licence:
 *
 * The MIT License (MIT)
 *
 * Copyright (c) 2019-present Drifty Co.
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy of this software
 * and associated documentation files (the "Software"), to deal in the Software without
 * restriction, including without limitation the rights to use, copy, modify, merge, publish,
 * distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the
 * Software is furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all copies or
 * substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING
 * BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
 * DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
 */
import {
  defineComponent,
  h,
  onMounted,
  ref,
  withDirectives,
  type AllowedComponentProps,
  type ComponentCustomProps,
  type DefineSetupFnComponent,
  type ObjectDirective,
  type PublicProps,
  type Ref,
  type VNodeProps,
} from 'vue';

/** The props every wrapper takes on top of its element's own. */
export interface InputProps<T> {
  /** The value `v-model` binds, on the components that support it. */
  modelValue?: T;
}

export type StencilVueComponent<
  Props,
  VModelType = string | number | boolean,
> = DefineSetupFnComponent<
  Props & InputProps<VModelType> & VNodeProps & AllowedComponentProps & ComponentCustomProps,
  {},
  {},
  Props & InputProps<VModelType> & VNodeProps & AllowedComponentProps & ComponentCustomProps
>;

const UPDATE_VALUE_EVENT = 'update:modelValue';
const MODEL_VALUE = 'modelValue';

/**
 * Vue adds every declared prop as a key of the props object, set or not. This default tells a
 * prop the app did not set from one it set to `undefined`.
 */
const EMPTY_PROP = Symbol();
const DEFAULT_EMPTY_PROP = { default: EMPTY_PROP };

const getComponentClasses = (classes: unknown): string[] => {
  return (classes as string | undefined)?.split(' ') || [];
};

const syncElementClasses = (
  elementRef: Ref<HTMLElement | undefined>,
  componentClasses: Set<string>,
  defaultClasses: string[] = [],
): string[] => {
  if (elementRef?.value) {
    const element = elementRef.value;
    // Makes sure the classes Vue was given are on the actual element.
    componentClasses.forEach((c) => {
      if (!!c && !element.classList.contains(c)) {
        element.classList.add(c);
      }
    });
  }
  return [...Array.from(elementRef.value?.classList || []), ...defaultClasses].filter(
    (c, i, self) => {
      return !componentClasses.has(c) && self.indexOf(c) === i;
    },
  );
};

/**
 * Defines a Vue component that wraps a web component.
 *
 * @param name The element's tag name.
 * @param defineCustomElement Registers the element; called once, when the wrapper is imported.
 * @param componentProps The element's properties (its `@Prop()`s).
 * @param emitProps The element's events (its `@Event()`s).
 * @param modelProp The property `v-model` binds to, such as `value`.
 * @param modelUpdateEvent The element's event (or events) that tells the value changed.
 * @param modelUpdateEventAttribute Where to read the new value on that event, as a path
 * (`detail.value`). By default it is read from the element: `target.<modelProp>`.
 * @param transformTagFn Maps the tag name to the one to render.
 */
export const defineContainer = <Props, VModelType = string | number | boolean>(
  name: string,
  defineCustomElement?: () => void,
  componentProps: string[] = [],
  emitProps: string[] = [],
  modelProp?: string,
  modelUpdateEvent?: string | string[],
  modelUpdateEventAttribute?: string,
  transformTagFn?: (tagName: string) => string,
): DefineSetupFnComponent<
  Props & InputProps<VModelType>,
  {},
  {},
  Props & InputProps<VModelType> & {},
  PublicProps
> => {
  if (defineCustomElement !== undefined) {
    defineCustomElement();
  }

  const emits = emitProps;
  const propOptions = componentProps.reduce<Record<string, typeof DEFAULT_EMPTY_PROP>>(
    (acc, prop) => {
      acc[prop] = DEFAULT_EMPTY_PROP;
      return acc;
    },
    {},
  );

  if (modelProp) {
    emits.push(UPDATE_VALUE_EVENT);
    propOptions[MODEL_VALUE] = DEFAULT_EMPTY_PROP;
  }

  // The props here are whatever was set on an instance of the component, not every property
  // of the element.
  const component = defineComponent(
    (props: Record<string, unknown>, { attrs, slots, emit }) => {
      let modelPropValue = modelProp ? props[modelProp] : undefined;
      const containerRef = ref<HTMLElement>();
      const classes = new Set(getComponentClasses(attrs.class));

      onMounted(() => {
        // Re-emits the element's events, so `@event` works on the wrapper.
        emitProps.forEach((eventName) => {
          containerRef.value?.addEventListener(eventName, (e: Event) => {
            emit(eventName, e);
          });
        });
      });

      /**
       * Updates the reference `v-model` is bound to. It must run in `created`: these listeners
       * and the app's own sit on the same element, and these must be added first so they fire
       * first. Otherwise the app's handler would read the reference before it is updated.
       */
      const vModelDirective: ObjectDirective<HTMLElement> = {
        created: (el) => {
          const eventsNames = Array.isArray(modelUpdateEvent)
            ? modelUpdateEvent
            : [modelUpdateEvent];
          eventsNames.forEach((eventName) => {
            el.addEventListener(eventName as string, (e: Event) => {
              // Only when the event comes from this element: the same event from a descendant
              // of the same kind bubbles through here and must not change this model.
              if ((e.target as HTMLElement).tagName === el.tagName && modelProp) {
                const resolvePath = (object: unknown, path: string): unknown => {
                  return path
                    .split('.')
                    .reduce<unknown>(
                      (value, key) =>
                        value !== undefined ? (value as Record<string, unknown>)[key] : undefined,
                      object,
                    );
                };
                const path = modelUpdateEventAttribute ?? `target.${modelProp}`;
                emit(UPDATE_VALUE_EVENT, resolvePath(e, path));
              }
            });
          });
        },
      };

      return () => {
        modelPropValue = modelProp ? props[modelProp] : undefined;

        getComponentClasses(attrs.class).forEach((value) => {
          classes.add(value);
        });

        const propsToAdd: Record<string, unknown> = {
          ref: containerRef,
          class: syncElementClasses(containerRef, classes),
        };

        for (const key in props) {
          const value = props[key];
          // Only what the app set: see "Changed" at the top of the file.
          if (Object.prototype.hasOwnProperty.call(props, key) && value !== EMPTY_PROP) {
            propsToAdd[key] = value;
          }

          // Registers a handler passed as an attribute (`on<Key>`) on the element.
          const eventHandlerKey = 'on' + key.slice(0, 1).toUpperCase() + key.slice(1);
          const eventHandler = attrs[eventHandlerKey];
          if (
            containerRef.value &&
            Object.prototype.hasOwnProperty.call(attrs, eventHandlerKey) &&
            'addEventListener' in containerRef.value
          ) {
            containerRef.value.addEventListener(key, eventHandler as EventListener);
          }
        }

        if (modelProp) {
          // A value set with `v-model` wins; otherwise the one set on the property itself.
          if (props[MODEL_VALUE] !== EMPTY_PROP) {
            propsToAdd[modelProp] = props[MODEL_VALUE];
          } else if (modelPropValue !== EMPTY_PROP) {
            propsToAdd[modelProp] = modelPropValue;
          }
        }

        // Only the components that support `v-model` need the directive.
        const tagName = transformTagFn ? transformTagFn(name) : name;
        const node = h(tagName, propsToAdd, slots.default && slots.default());
        return modelProp === undefined ? node : withDirectives(node, [[vModelDirective]]);
      };
    },
    {
      name,
      props: propOptions,
      emits,
    },
  );
  return component as unknown as DefineSetupFnComponent<
    Props & InputProps<VModelType>,
    {},
    {},
    Props & InputProps<VModelType> & {},
    PublicProps
  >;
};
