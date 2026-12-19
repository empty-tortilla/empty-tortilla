import { newSpecPage } from '@stencil/core/testing';
import { isOwnEvent, shieldInnerEvents } from './shield-events';

async function setup() {
  const page = await newSpecPage({
    components: [],
    html: `<div id="root"><span class="child" id="a"><b id="deep"></b></span><span class="child" id="b"></span><i id="other"></i></div>`,
  });
  const root = page.doc.querySelector('#root') as HTMLElement;
  const reached: string[] = [];
  root.addEventListener('inner-change', (e) => reached.push((e.target as Element).id));
  root.addEventListener('inner-open', (e) => reached.push(`open:${(e.target as Element).id}`));
  const fire = (id: string, name = 'inner-change') =>
    page.doc.querySelector(`#${id}`)!.dispatchEvent(new Event(name, { bubbles: true }));
  return { page, root, reached, fire };
}

describe('shieldInnerEvents', () => {
  it('stops the named events at every matching child, so the root never sees them', async () => {
    const { root, reached, fire } = await setup();
    shieldInnerEvents(root, '.child', ['inner-change', 'inner-open']);
    fire('a');
    fire('b');
    fire('a', 'inner-open');
    expect(reached).toEqual([]);
  });

  it('stops an event from deeper inside a child too, at the child', async () => {
    const { root, reached, fire } = await setup();
    shieldInnerEvents(root, '.child', ['inner-change']);
    fire('deep');
    expect(reached).toEqual([]);
  });

  it('lets other names and non-matching elements through', async () => {
    const { root, reached, fire } = await setup();
    shieldInnerEvents(root, '.child', ['inner-change']);
    fire('a', 'inner-open');
    fire('other');
    expect(reached).toEqual(['open:a', 'other']);
  });

  it('runs the handler with the event before stopping it', async () => {
    const { root, reached, fire } = await setup();
    const seen: string[] = [];
    shieldInnerEvents(root, '.child', ['inner-change'], (e) => {
      seen.push(`${e.type}@${(e.currentTarget as Element).id}`);
    });
    fire('b');
    expect(seen).toEqual(['inner-change@b']);
    expect(reached).toEqual([]);
  });

  it('wires a child once across calls when given a WeakSet', async () => {
    const { root, fire } = await setup();
    const seen = new WeakSet<Element>();
    let calls = 0;
    shieldInnerEvents(root, '.child', ['inner-change'], () => calls++, seen);
    shieldInnerEvents(root, '.child', ['inner-change'], () => calls++, seen);
    fire('a');
    expect(calls).toBe(1);
  });

  it('wires again on every call without one', async () => {
    const { root, fire } = await setup();
    let calls = 0;
    shieldInnerEvents(root, '.child', ['inner-change'], () => calls++);
    shieldInnerEvents(root, '.child', ['inner-change'], () => calls++);
    fire('a');
    expect(calls).toBe(2);
  });

  it('does nothing without a root', () => {
    expect(() => shieldInnerEvents(null, '.child', ['x'])).not.toThrow();
    expect(() => shieldInnerEvents(undefined, '.child', ['x'])).not.toThrow();
  });
});

describe('isOwnEvent', () => {
  it('holds for the element’s own event and not for one bubbling through it', async () => {
    const { page } = await setup();
    const a = page.doc.querySelector('#a')!;
    const results: boolean[] = [];
    a.addEventListener('ping', (e) => results.push(isOwnEvent(e)));
    a.dispatchEvent(new Event('ping', { bubbles: true }));
    page.doc.querySelector('#deep')!.dispatchEvent(new Event('ping', { bubbles: true }));
    expect(results).toEqual([true, false]);
  });
});
