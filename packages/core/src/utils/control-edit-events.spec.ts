import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { CONTROL_EDIT_EVENTS } from './control-edit-events';

const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory()
      ? walk(join(dir, d.name))
      : d.name.endsWith('.tsx') && !d.name.includes('.spec.')
        ? [join(dir, d.name)]
        : [],
  );

const sources = walk(join(process.cwd(), 'src/components')).map((file) =>
  readFileSync(file, 'utf8'),
);

/** `emptyTortilla…` names of every `@Event()` a source declares. */
const declaredEvents = (src: string) =>
  [...src.matchAll(/@Event\([^)]*\)\s*(emptyTortilla\w+)[?!]?\s*:/g)].map((m) => m[1]);

const pascal = (tag: string) =>
  tag
    .replace(/^empty-tortilla-/, '')
    .split('-')
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join('');

describe('CONTROL_EDIT_EVENTS', () => {
  it("lists every named control's own Input and Change events", () => {
    const expected = sources
      .filter(
        (src) => /formAssociated:\s*true/.test(src) || /@Prop\([^)]*\)\s*name[?!]?\s*:/.test(src),
      )
      .flatMap((src) => {
        const tag = /tag:\s*'([a-z-]+)'/.exec(src)?.[1];
        if (!tag) return [];
        const own = new Set([
          `emptyTortilla${pascal(tag)}Input`,
          `emptyTortilla${pascal(tag)}Change`,
        ]);
        return declaredEvents(src).filter((name) => own.has(name));
      });
    expect(expected.length).toBeGreaterThan(30);
    expect(expected.filter((name) => !CONTROL_EDIT_EVENTS.includes(name))).toEqual([]);
  });

  it('names only events a component declares, once each', () => {
    const declared = new Set(sources.flatMap(declaredEvents));
    expect(CONTROL_EDIT_EVENTS.filter((name) => !declared.has(name))).toEqual([]);
    expect(new Set(CONTROL_EDIT_EVENTS).size).toBe(CONTROL_EDIT_EVENTS.length);
  });
});
