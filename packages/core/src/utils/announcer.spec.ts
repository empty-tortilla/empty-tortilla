import { afterEach, beforeEach, vi } from 'vitest';
import { newSpecPage } from '@stencil/core/testing';
import { Announcer, KEEP_MS, READY_MS, contentText, joinParts } from './announcer';

/** A document to build in: these specs run without a global one. */
const makeDoc = async () => (await newSpecPage({ components: [], html: `<main></main>` })).doc;

const entries = (root: HTMLElement, lane: string) =>
  Array.from(root.querySelectorAll(`[data-lane="${lane}"] > div`)).map((e) => e.textContent);

describe('Announcer', () => {
  let root: HTMLElement;
  beforeEach(async () => {
    const doc = await makeDoc();
    vi.useFakeTimers();
    root = doc.createElement('div');
    doc.body.appendChild(root);
  });
  afterEach(() => {
    vi.useRealTimers();
    root.remove();
  });

  it('builds a polite and an assertive lane once, and never changes their urgency', () => {
    const a = new Announcer();
    a.attach(root);
    a.attach(root);
    const lanes = Array.from(root.children);
    expect(lanes.map((l) => [l.getAttribute('data-lane'), l.getAttribute('aria-live')])).toEqual([
      ['polite', 'polite'],
      ['assertive', 'assertive'],
    ]);
    expect(lanes.every((l) => l.getAttribute('aria-atomic') === 'false')).toBe(true);
    // A second announcer on the same container (a server render, a re-attach) reuses them.
    new Announcer().attach(root);
    expect(root.children.length).toBe(2);
  });

  it('writes nothing until the lanes have existed for READY_MS, then one whole entry', () => {
    const a = new Announcer();
    a.attach(root);
    a.announce(['Hello!', '', 'This is a default toast.'], 'polite');
    expect(entries(root, 'polite')).toEqual([]);
    vi.advanceTimersByTime(READY_MS);
    // One text node: child blocks would each be reported inserted, and read a second time.
    const [entry] = Array.from(root.querySelectorAll('[data-lane="polite"] > div'));
    expect(entry.children).toHaveLength(0);
    expect(entry.childNodes).toHaveLength(1);
    expect(entry.firstChild!.nodeType).toBe(3);
    expect(entry.textContent).toBe('Hello! This is a default toast.');
    // Later announcements are written at once, in order, each its own entry.
    a.announce('  Second   one ', undefined);
    a.announce('Now', 'assertive');
    expect(entries(root, 'polite')).toEqual(['Hello! This is a default toast.', 'Second one']);
    expect(entries(root, 'assertive')).toEqual(['Now']);
  });

  it('joins parts with a pause: ". " unless a part already ends a sentence', () => {
    expect(joinParts(['Saved', 'All done.'])).toBe('Saved. All done.');
    expect(joinParts(['Heads up!', 'Read this'])).toBe('Heads up! Read this');
    expect(joinParts(['Why?', 'Because', 'Done:', 'three'])).toBe('Why? Because. Done: three');
    expect(joinParts(['Wait…', 'there'])).toBe('Wait… there');
    // Full-width forms end a sentence too.
    expect(joinParts(['保存しました。', '完了'])).toBe('保存しました。 完了');
    expect(joinParts(['注意！', '確認', '本当？', 'はい：', 'いいえ'])).toBe(
      '注意！ 確認. 本当？ はい： いいえ',
    );
    expect(joinParts(['One'])).toBe('One');
    expect(joinParts([])).toBe('');
  });

  it('off, empty text or no container says nothing; entries are removed after KEEP_MS', () => {
    const a = new Announcer();
    a.announce('Before attach', 'polite');
    a.attach(root);
    vi.advanceTimersByTime(READY_MS);
    a.announce('Hidden', 'off');
    a.announce('   ', 'polite');
    a.announce('Kept a while', 'nonsense' as never, 'assertive');
    expect(entries(root, 'polite')).toEqual([]);
    expect(entries(root, 'assertive')).toEqual(['Kept a while']);
    vi.advanceTimersByTime(KEEP_MS);
    expect(entries(root, 'assertive')).toEqual([]);
  });

  it('stop() drops what is waiting and every entry', () => {
    const a = new Announcer();
    a.attach(root);
    a.announce('Waiting', 'polite');
    a.stop();
    vi.advanceTimersByTime(READY_MS);
    expect(entries(root, 'polite')).toEqual([]);
  });
});

describe('contentText', () => {
  let doc: Document;
  beforeEach(async () => {
    doc = await makeDoc();
  });
  const el = (html: string) => {
    const div = doc.createElement('div');
    div.innerHTML = html;
    return div;
  };

  it('reads content as a reader would: hidden parts out, labels and alt in, blocks break words', () => {
    expect(
      contentText(
        el(
          '<b>Ana</b><p>Did the <em>deploy</em> go out?</p><span aria-hidden="true">✓✓</span><span hidden>x</span>',
        ),
      ),
    ).toBe('Ana Did the deploy go out?');
    expect(contentText(el('<img alt="A cat"><button aria-label="Like">♥</button>'))).toBe(
      'A cat Like',
    );
    expect(contentText(el('un<em>believ</em>able<script>x()</script>'))).toBe('unbelievable');
    expect(contentText(null)).toBe('');
  });
});
