import { vi } from 'vitest';
import { newSpecPage, SpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaChatComposer } from './chat-composer';
import { EmptyTortillaTextarea } from '../textarea/textarea';
import { EmptyTortillaTextField } from '../text-field/text-field';
import { EmptyTortillaField } from '../field/field';
import { EmptyTortillaLabel } from '../label/label';
import { EmptyTortillaFileUpload } from '../file-upload/file-upload';
import { EmptyTortillaChip } from '../../display/chip/chip';
import { EmptyTortillaToolbar } from '../../interactive/toolbar/toolbar';
import { EmptyTortillaButton } from '../../interactive/button/button';
import { EmptyTortillaRichText } from '../rich-text/rich-text';
import { normalizeLinkUrl } from './formats';

const COMPONENTS = [
  EmptyTortillaChatComposer,
  EmptyTortillaTextarea,
  EmptyTortillaTextField,
  EmptyTortillaField,
  EmptyTortillaLabel,
  EmptyTortillaFileUpload,
  EmptyTortillaChip,
  EmptyTortillaToolbar,
  EmptyTortillaButton,
  EmptyTortillaRichText,
];

async function mount(attrs = '', inner = ''): Promise<SpecPage> {
  return newSpecPage({
    components: COMPONENTS,
    html: `<empty-tortilla-chat-composer aria-label="Message" ${attrs}>${inner}</empty-tortilla-chat-composer>`,
  });
}
const root = (page: SpecPage) =>
  page.root!.querySelector<HTMLElement>('[data-empty-tortilla-component-name="chat-composer"]')!;
const control = (page: SpecPage) => page.root!.querySelector<HTMLTextAreaElement>('textarea')!;
const send = (page: SpecPage) =>
  page.root!.querySelector<HTMLButtonElement>('[data-part="send"] button')!;
const attach = (page: SpecPage) =>
  page.root!.querySelector<HTMLButtonElement>('[data-part="attach-button"]')!;
// mock-doc does not mirror `disabled`/`readOnly` into properties: read the attributes.
const off = (el: Element) => el.hasAttribute('disabled');

async function type(page: SpecPage, text: string) {
  const el = control(page);
  el.value = text;
  el.dispatchEvent(new Event('input', { bubbles: true }));
  await page.waitForChanges();
}
function key(page: SpecPage, init: KeyboardEventInit & { composing?: boolean; code229?: boolean }) {
  const ev = new KeyboardEvent('keydown', {
    key: 'Enter',
    bubbles: true,
    cancelable: true,
    ...init,
  });
  if (init.composing) Object.defineProperty(ev, 'isComposing', { value: true });
  if (init.code229) Object.defineProperty(ev, 'keyCode', { value: 229 });
  control(page).dispatchEvent(ev);
  return ev;
}
const file = (name: string, size = 10) =>
  new File([new Uint8Array(size)], name, { type: 'text/plain' });
async function attachFiles(page: SpecPage, files: File[]) {
  page
    .root!.querySelector('empty-tortilla-file-upload')!
    .dispatchEvent(
      new CustomEvent('emptyTortillaFileUploadChange', { detail: files, bubbles: true }),
    );
  await page.waitForChanges();
}

describe('empty-tortilla-chat-composer — value model', () => {
  it('fires nothing at load or for a programmatic write', async () => {
    const page = await newSpecPage({ components: COMPONENTS, html: '<div id="w"></div>' });
    const seen: string[] = [];
    for (const name of ['emptyTortillaChatComposerInput', 'emptyTortillaChatComposerChange'])
      page.doc.addEventListener(name, () => seen.push(name));
    page.doc.getElementById('w')!.innerHTML =
      '<empty-tortilla-chat-composer aria-label="M" default-value="Hi"></empty-tortilla-chat-composer>';
    await page.waitForChanges();
    const el = page.doc.querySelector('empty-tortilla-chat-composer') as any;
    expect(el.value).toBe('Hi');
    el.value = 'Set';
    await page.waitForChanges();
    expect(seen).toEqual([]);
  });

  it('reset fires Change only when the value changed', async () => {
    const page = await mount('default-value="Hi"');
    const change = vi.fn();
    page.root!.addEventListener('emptyTortillaChatComposerChange', change);
    (page.rootInstance as any).formResetCallback();
    expect(change).not.toHaveBeenCalled();
  });

  it('a prevented Change puts back the value the box had when focused', async () => {
    const page = await mount('value="first"');
    page.root!.addEventListener('emptyTortillaChatComposerChange', (e) => e.preventDefault());
    const field = page.root!.querySelector('empty-tortilla-textarea')!;
    field.dispatchEvent(
      new CustomEvent('emptyTortillaTextareaFocus', { detail: new FocusEvent('focus') }),
    );
    await type(page, 'second');
    const inner = new CustomEvent('emptyTortillaTextareaChange', {
      detail: 'second',
      cancelable: true,
    });
    field.dispatchEvent(inner);
    await page.waitForChanges();
    expect((page.root as any).value).toBe('first');
    expect(inner.defaultPrevented).toBe(true);
  });

  it('a restored state puts the text back, with no event', async () => {
    const page = await mount();
    const change = vi.fn();
    page.root!.addEventListener('emptyTortillaChatComposerChange', change);
    (page.rootInstance as any).formStateRestoreCallback(JSON.stringify(['back']));
    await page.waitForChanges();
    expect((page.root as any).value).toBe('back');
    expect(control(page).value).toBe('back');
    expect(change).not.toHaveBeenCalled();
  });

  it('a host aria-label moves to the box; the composed box is out of every form', async () => {
    const page = await mount();
    expect(page.root!.hasAttribute('aria-label')).toBe(false);
    expect(control(page).getAttribute('aria-label')).toBe('Message');
    expect(page.root!.querySelector('empty-tortilla-textarea')!.getAttribute('form')).toBe('');
  });

  it('reads linkLabels as a JSON attribute', async () => {
    const page = await mount(`rich-text link-labels='{"apply":"Ajouter"}'`);
    expect((page.rootInstance as any).linkLabel('apply')).toBe('Ajouter');
    expect((page.rootInstance as any).linkLabel('cancel')).toBe('Cancel');
  });
});

describe('empty-tortilla-chat-composer', () => {
  it('renders a named group with a labelled textarea, an attach button and a disabled send', async () => {
    const page = await mount('placeholder="Write a message"');
    const r = root(page);
    expect(r.getAttribute('role')).toBe('group');
    expect(r.getAttribute('data-state')).toBe('default');
    expect(r.getAttribute('data-empty')).toBe('true');
    const ta = control(page);
    expect(ta.getAttribute('placeholder')).toBe('Write a message');
    expect(ta.getAttribute('rows')).toBe('1');
    // The invisible name is the control's own aria-label: no hidden <label>, so a required
    // mark never stands alone where the label would be.
    expect(ta.getAttribute('aria-label')).toBe('Message');
    expect(page.root!.querySelector(`label[for="${ta.id}"]`)).toBeNull();
    expect(attach(page)).toBeTruthy();
    // The attach button is the toolbar's first control; the file-upload keeps only the chips.
    expect(attach(page).closest('[role="toolbar"]')).toBeTruthy();
    expect(page.root!.querySelector('[data-part="dropzone"]')).toBeNull();
    expect(page.root!.querySelector('[data-part="attach-text"]')!.textContent).toBe('Attach files');
    expect(off(send(page))).toBe(true);
    expect(send(page).getAttribute('aria-label')).toBe('Send');
    expect(send(page).textContent).toContain('Send');
    expect(page.root!.querySelector('[role="toolbar"]')!.getAttribute('aria-label')).toBe(
      'Message tools',
    );
  });

  it('renders in reading order: chips, then the field, then one toolbar, then send', async () => {
    const page = await mount('rich-text', '<button slot="toolbar" type="button">Emoji</button>');
    await (page.root!.querySelector('empty-tortilla-file-upload') as any).addFiles([file('a.txt')]);
    await page.waitForChanges();
    const r = root(page);
    const parts = Array.from(r.children).map((el) => el.getAttribute('data-part'));
    expect(parts).toEqual(['attachments', 'field', 'footer', 'send-status']);
    // Everything but send lives in the toolbar, attach first: one Tab stop, arrows inside.
    const toolbar = page.root!.querySelector('[data-part="footer"] [role="toolbar"]')!;
    const inToolbar = Array.from(toolbar.querySelectorAll('button')).map(
      (b) => b.getAttribute('data-part') ?? b.textContent,
    );
    expect(inToolbar[0]).toBe('attach-button');
    expect(inToolbar.slice(1, 7).every((p) => p === 'format-button')).toBe(true);
    expect(inToolbar.at(-1)).toBe('Emoji');
    expect(send(page).closest('[role="toolbar"]')).toBeNull();
    expect(
      page.root!.querySelector('[data-part="attachments"] [data-part="close-button"]'),
    ).toBeTruthy();
  });

  it('the attach button opens the picker; dropped files go through the file-upload', async () => {
    const page = await mount();
    const fu = page.root!.querySelector('empty-tortilla-file-upload') as HTMLElement & {
      openPicker: () => Promise<void>;
      addFiles: (f: File[]) => Promise<void>;
    };
    const open = vi.spyOn(fu, 'openPicker').mockResolvedValue(undefined);
    const add = vi.spyOn(fu, 'addFiles').mockResolvedValue(undefined);
    attach(page).click();
    expect(open).toHaveBeenCalledTimes(1);
    const r = root(page);
    const f = file('drop.txt');
    const drag = (type: string) => {
      const ev = new Event(type, { bubbles: true, cancelable: true }) as DragEvent;
      Object.defineProperty(ev, 'dataTransfer', { value: { types: ['Files'], files: [f] } });
      r.dispatchEvent(ev);
      return ev;
    };
    expect(drag('dragover').defaultPrevented).toBe(true);
    await page.waitForChanges();
    expect(r.getAttribute('data-drag-over')).toBe('true');
    expect(drag('drop').defaultPrevented).toBe(true);
    await page.waitForChanges();
    expect(add).toHaveBeenCalledWith([f]);
    expect(r.hasAttribute('data-drag-over')).toBe(false);
  });

  it('typing enables send and reports input; Enter submits the text and clears the box', async () => {
    const page = await mount();
    const input = vi.fn();
    const submit = vi.fn();
    page.root!.addEventListener('emptyTortillaChatComposerInput', input);
    page.root!.addEventListener('emptyTortillaChatComposerSubmit', submit);
    await type(page, 'Hello');
    expect(input.mock.calls.at(-1)![0].detail).toBe('Hello');
    expect((page.root as any).value).toBe('Hello');
    expect(off(send(page))).toBe(false);
    expect(root(page).getAttribute('data-empty')).toBe('false');
    const ev = key(page, {});
    await page.waitForChanges();
    expect(ev.defaultPrevented).toBe(true);
    expect(submit).toHaveBeenCalledTimes(1);
    expect(submit.mock.calls[0][0].detail).toEqual({ text: 'Hello', files: [] });
    expect((page.root as any).value).toBe('');
    expect(off(send(page))).toBe(true);
  });

  it('Shift+Enter, a composing IME and keyCode 229 never send; Ctrl/⌘+Enter always does', async () => {
    const page = await mount();
    const submit = vi.fn();
    page.root!.addEventListener('emptyTortillaChatComposerSubmit', submit);
    await type(page, 'Line');
    expect(key(page, { shiftKey: true }).defaultPrevented).toBe(false);
    expect(key(page, { composing: true }).defaultPrevented).toBe(false);
    expect(key(page, { code229: true }).defaultPrevented).toBe(false);
    await page.waitForChanges();
    expect(submit).not.toHaveBeenCalled();
    key(page, { ctrlKey: true });
    await page.waitForChanges();
    expect(submit).toHaveBeenCalledTimes(1);

    const noEnter = await mount('submit-on-enter="false"');
    const submit2 = vi.fn();
    noEnter.root!.addEventListener('emptyTortillaChatComposerSubmit', submit2);
    await type(noEnter, 'Line');
    expect(key(noEnter, {}).defaultPrevented).toBe(false);
    key(noEnter, { metaKey: true });
    await noEnter.waitForChanges();
    expect(submit2).toHaveBeenCalledTimes(1);
  });

  it('a blank box cannot send unless allowEmpty; a cancelled submit keeps the draft', async () => {
    const page = await mount();
    const submit = vi.fn();
    page.root!.addEventListener('emptyTortillaChatComposerSubmit', submit);
    expect(await (page.root as any).submit()).toBe(false);
    await type(page, '   ');
    expect(off(send(page))).toBe(true);
    expect(submit).not.toHaveBeenCalled();

    const loose = await mount('allow-empty');
    expect(off(send(loose))).toBe(false);
    expect(await (loose.root as any).submit()).toBe(true);

    const kept = await mount();
    kept.root!.addEventListener('emptyTortillaChatComposerSubmit', (e) => e.preventDefault());
    await type(kept, 'Draft');
    expect(await (kept.root as any).submit()).toBe(false);
    expect((kept.root as any).value).toBe('Draft');
  });

  it('busy disables send and marks the group; disabled and readonly refuse everything', async () => {
    const busy = await mount('busy value="Sending this"');
    expect(root(busy).getAttribute('data-state')).toBe('busy');
    expect(root(busy).getAttribute('aria-busy')).toBe('true');
    expect(off(send(busy))).toBe(true);
    expect(send(busy).getAttribute('aria-label')).toBe('Sending…');
    expect(off(control(busy))).toBe(false);
    expect(await (busy.root as any).submit()).toBe(false);

    const dis = await mount('disabled value="x"');
    expect(root(dis).getAttribute('data-state')).toBe('disabled');
    expect(off(control(dis))).toBe(true);
    expect(off(attach(dis))).toBe(true);
    expect(off(send(dis))).toBe(true);

    const ro = await mount('readonly value="x"');
    expect(root(ro).getAttribute('data-state')).toBe('readonly');
    expect(control(ro).hasAttribute('readonly')).toBe(true);
    expect(off(send(ro))).toBe(true);
    expect(await (ro.root as any).submit()).toBe(false);
  });

  it('attachments enable send on their own, ride in the submit detail and clear with it', async () => {
    const page = await mount();
    const attachEv = vi.fn();
    const submit = vi.fn();
    page.root!.addEventListener('emptyTortillaChatComposerAttach', attachEv);
    page.root!.addEventListener('emptyTortillaChatComposerSubmit', submit);
    const f = file('notes.txt');
    await attachFiles(page, [f]);
    expect(attachEv.mock.calls[0][0].detail.files).toEqual([f]);
    expect(await (page.root as any).getFiles()).toEqual([f]);
    expect(off(send(page))).toBe(false);
    expect(await (page.root as any).submit()).toBe(true);
    expect(submit.mock.calls[0][0].detail).toEqual({ text: '', files: [f] });
    expect(await (page.root as any).getFiles()).toEqual([]);
  });

  it('turns the attachments off, and hides the send label when asked', async () => {
    const page = await mount('attachments="false" hide-send-label send-label="Post"');
    expect(page.root!.querySelector('[data-part="attachments"]')).toBeNull();
    expect(page.root!.querySelector('[data-part="attach-button"]')).toBeNull();
    // Nothing left to hold: no empty toolbar.
    expect(page.root!.querySelector('[role="toolbar"]')).toBeNull();
    expect(send(page).getAttribute('aria-label')).toBe('Post');
    expect(send(page).querySelector('[data-part="label"]')!.textContent).toBe('');
  });

  it('puts the send-icon slot inside the send button, in its start-icon', async () => {
    // Slot names differ (send-icon → start-icon), so a bare forwarded slot never reached the
    // button; the composer's own wrapper span carries it there.
    const page = await mount('hide-send-label', '<svg slot="send-icon" data-arrow></svg>');
    const icon = page.root!.querySelector('[data-arrow]')!;
    expect(send(page).contains(icon)).toBe(true);
    expect(icon.closest('[data-part="start-icon"]')).not.toBeNull();
    expect(icon.parentElement!.getAttribute('data-part')).toBe('send-icon');
  });

  it('names the toolbar and holds the attach button before the slotted tools', async () => {
    const page = await mount(
      'toolbar-label="Formatting"',
      '<button slot="toolbar" type="button">Bold</button><span slot="attach-icon">📎</span>',
    );
    const tb = page.root!.querySelector('[role="toolbar"]')!;
    expect(tb.getAttribute('aria-label')).toBe('Formatting');
    const buttons = Array.from(tb.querySelectorAll('button'));
    expect(buttons[0].getAttribute('data-part')).toBe('attach-button');
    expect(buttons[1].textContent).toBe('Bold');
    expect(attach(page).getAttribute('aria-label')).toBe('Attach files');
    expect(page.root!.querySelector('[data-part="attach-text"]')).toBeNull();
    expect(attach(page).textContent).toContain('📎');
  });

  it('a form reset returns to the default text and reports it; a controlled value flows in', async () => {
    const page = await mount('default-value="Hi there"');
    const change = vi.fn();
    page.root!.addEventListener('emptyTortillaChatComposerChange', change);
    expect(control(page).value).toBe('Hi there');
    await type(page, 'Edited');
    (page.rootInstance as any).formResetCallback();
    await page.waitForChanges();
    expect((page.root as any).value).toBe('Hi there');
    expect(change.mock.calls.at(-1)![0].detail).toBe('Hi there');
    (page.root as any).value = 'From outside';
    await page.waitForChanges();
    expect(control(page).value).toBe('From outside');
    expect(off(send(page))).toBe(false);
    await (page.root as any).clear();
    await page.waitForChanges();
    expect(control(page).value).toBe('');
  });

  it('clamps rows between minRows and maxRows, and formats the count for the locale', async () => {
    const page = await mount('min-rows="2" max-rows="4" show-count maxlength="100" locale="ar-EG"');
    expect(control(page).getAttribute('rows')).toBe('2');
    const count = page.root!.querySelector('[data-part="count"]')!;
    expect(count.textContent).toContain('١٠٠');
    const swapped = await mount('min-rows="5" max-rows="2"');
    expect(control(swapped).getAttribute('rows')).toBe('5');
  });

  it('applies class props', async () => {
    const page = await mount(
      'outer-class="o" field-class="f" textarea-class="t" attachments-class="a" attach-button-class="ab" footer-class="fo" toolbar-class="tb" send-class="s" count-class="c" show-count',
      '<button slot="toolbar" type="button">Bold</button>',
    );
    expect(root(page).classList.contains('o')).toBe(true);
    expect(
      page
        .root!.querySelector('[data-empty-tortilla-component-name="textarea"]')!
        .classList.contains('f'),
    ).toBe(true);
    expect(control(page).classList.contains('t')).toBe(true);
    expect(page.root!.querySelector('[data-part="attachments"]')!.classList.contains('a')).toBe(
      true,
    );
    expect(attach(page).classList.contains('ab')).toBe(true);
    expect(page.root!.querySelector('[data-part="footer"]')!.classList.contains('fo')).toBe(true);
    expect(page.root!.querySelector('[role="toolbar"]')!.classList.contains('tb')).toBe(true);
    expect(send(page).classList.contains('s')).toBe(true);
    expect(page.root!.querySelector('[data-part="count"]')!.classList.contains('c')).toBe(true);
  });

  describe('rich text', () => {
    const editor = (page: SpecPage) =>
      page.root!.querySelector<HTMLElement>('[data-part="editor"]')!;
    async function edit(page: SpecPage, html: string) {
      const ed = editor(page);
      ed.innerHTML = html;
      ed.dispatchEvent(new Event('input', { bubbles: true }));
      await page.waitForChanges();
    }
    const enter = (page: SpecPage, init: KeyboardEventInit = {}) => {
      const ev = new KeyboardEvent('keydown', {
        key: 'Enter',
        bubbles: true,
        cancelable: true,
        ...init,
      });
      editor(page).dispatchEvent(ev);
      return ev;
    };

    it('swaps the textarea for a sanitised contenteditable editor with the formatting toolbar', async () => {
      const page = await mount('rich-text');
      expect(control(page)).toBeNull();
      const ed = editor(page);
      expect(ed.getAttribute('role')).toBe('textbox');
      expect(ed.getAttribute('aria-label')).toBe('Message');
      expect(root(page).getAttribute('data-mode')).toBe('rich');
      const tb = page.root!.querySelector('[data-part="footer"] [role="toolbar"]')!;
      expect(tb.getAttribute('aria-label')).toBe('Message tools');
      const formats = Array.from(tb.querySelectorAll('[data-part="format-button"]')).map((b) =>
        b.getAttribute('data-command'),
      );
      expect(formats).toEqual(['bold', 'italic', 'code', 'link', 'bulletList', 'numberedList']);
      expect(tb.querySelector('[data-command="bold"]')!.getAttribute('aria-label')).toBe('Bold');
      expect(tb.querySelector('[data-command="bold"]')!.getAttribute('aria-pressed')).toBe('false');
      const named = await mount('rich-text format-labels=\'{"bold":"Gras"}\' rich-toolbar="false"');
      expect(named.root!.querySelector('[data-part="format-button"]')).toBeNull();
      // The JSON attribute stays as given; the button reads it.
      expect((named.root as any).formatLabels).toBe('{"bold":"Gras"}');
      expect((named.rootInstance as any).formatLabel('bold')).toBe('Gras');
    });

    it('Enter submits text and sanitised html, then clears; Shift+Enter does not', async () => {
      const page = await mount('rich-text');
      const submit = vi.fn();
      const input = vi.fn();
      page.root!.addEventListener('emptyTortillaChatComposerSubmit', submit);
      page.root!.addEventListener('emptyTortillaChatComposerInput', input);
      await edit(page, '<p>Hello <b onclick="x()">team</b></p><p>bye<script>1</script></p>');
      expect(input.mock.calls.at(-1)![0].detail).toBe('<p>Hello <b>team</b></p><p>bye</p>');
      expect((page.root as any).value).toBe('<p>Hello <b>team</b></p><p>bye</p>');
      expect(off(send(page))).toBe(false);
      expect(enter(page, { shiftKey: true }).defaultPrevented).toBe(false);
      expect(submit).not.toHaveBeenCalled();
      const ev = enter(page);
      await page.waitForChanges();
      expect(ev.defaultPrevented).toBe(true);
      expect(submit.mock.calls[0][0].detail).toEqual({
        text: 'Hello team\nbye',
        html: '<p>Hello <b>team</b></p><p>bye</p>',
        files: [],
      });
      expect((page.root as any).value).toBe('');
      expect(editor(page).innerHTML).toBe('');
      expect(off(send(page))).toBe(true);
    });

    it('a formatting button runs its command without taking the selection, and is locked with the box', async () => {
      const page = await mount('rich-text');
      const exec = vi.fn();
      (document as any).execCommand = exec;
      const bold = page.root!.querySelector<HTMLElement>('[data-command="bold"]')!;
      // Both presses: where `mousedown` still arrives after a cancelled `pointerdown`, it is
      // the event that would move focus.
      for (const type of ['pointerdown', 'mousedown']) {
        const down = new Event(type, { bubbles: true, cancelable: true });
        bold.dispatchEvent(down);
        expect(down.defaultPrevented).toBe(true);
      }
      bold.click();
      await page.waitForChanges();
      expect(exec).toHaveBeenCalledWith('bold', false, undefined);
      page.root!.querySelector<HTMLElement>('[data-command="bulletList"]')!.click();
      await page.waitForChanges();
      expect(exec).toHaveBeenLastCalledWith('insertUnorderedList', false, undefined);
      const ro = await mount('rich-text readonly');
      expect(off(ro.root!.querySelector('[data-command="bold"]')!)).toBe(true);
    });

    it('counts the text a reader sees, marks over the limit and blocks send; the form value is the html', async () => {
      const page = await mount('rich-text show-count maxlength="5" name="m"');
      await edit(page, '<p>Hi <i>you</i></p>');
      const count = page.root!.querySelector('[data-part="count"]')!;
      expect(count.textContent).toBe('6 / 5'.replace('6 / 5', '1 over the limit'));
      expect(count.getAttribute('data-state')).toBe('over');
      expect(editor(page).getAttribute('aria-invalid')).toBe('true');
      expect(off(send(page))).toBe(true);
      // The form value is the HTML (FormData itself is covered in chat-composer.form.e2e.ts).
      expect((page.rootInstance as any).message()).toBe('<p>Hi <i>you</i></p>');
      await edit(page, '<p>Hi</p>');
      expect(count.textContent).toBe('2 / 5');
      expect(off(send(page))).toBe(false);
    });

    it('a value set from outside is sanitised and read back as text; clear() empties the editor', async () => {
      const page = await mount('rich-text value="<p>Start<img src=x onerror=alert(1)></p>"');
      expect((page.root as any).value).toBe('<p>Start</p>');
      expect(editor(page).innerHTML).toBe('<p>Start</p>');
      (page.root as any).value = '<p>New</p>';
      await page.waitForChanges();
      expect(editor(page).innerHTML).toBe('<p>New</p>');
      await (page.root as any).clear();
      await page.waitForChanges();
      expect(editor(page).innerHTML).toBe('');
      expect(root(page).getAttribute('data-empty')).toBe('true');
    });

    it('the Link button opens the link panel: labels, classes, Escape and Cancel close it', async () => {
      const page = await mount(
        `rich-text link-panel-class="lp" link-input-class="li" link-button-class="lb" link-labels='{"url":"Adresse","apply":"Lier"}'`,
      );
      await (page.root as any).applyFormat('link');
      await page.waitForChanges();
      const panel = page.root!.querySelector<HTMLElement>('[data-part="link-panel"]')!;
      expect(panel).not.toBeNull();
      expect(panel.getAttribute('role')).toBe('group');
      expect(panel.classList.contains('lp')).toBe(true);
      expect(panel.querySelector('label')!.textContent).toContain('Adresse');
      expect(panel.querySelector('input')!.getAttribute('type')).toBe('url');
      expect(panel.querySelector('input')!.classList.contains('li')).toBe(true);
      const actions = Array.from(panel.querySelectorAll('[data-part="link-action"]'));
      expect(actions.map((a) => a.getAttribute('data-action'))).toEqual(['apply', 'cancel']);
      expect(actions[0].querySelector('button')!.textContent).toContain('Lier');
      expect(actions[0].querySelector('button')!.classList.contains('lb')).toBe(true);
      panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="link-panel"]')).toBeNull();

      await (page.root as any).applyFormat('link');
      await page.waitForChanges();
      const cancel = page.root!.querySelector<HTMLElement>('[data-action="cancel"]')!;
      cancel.dispatchEvent(new CustomEvent('emptyTortillaButtonClick', { bubbles: true }));
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="link-panel"]')).toBeNull();
    });

    it('an address that is not one shows the error and keeps the panel open', async () => {
      const page = await mount('rich-text');
      await (page.root as any).applyFormat('link');
      await page.waitForChanges();
      const field = page.root!.querySelector<HTMLElement>('[data-part="link-input"]')!;
      field.dispatchEvent(new CustomEvent('emptyTortillaTextFieldInput', { detail: 'not a url' }));
      const apply = page.root!.querySelector<HTMLElement>('[data-action="apply"]')!;
      apply.dispatchEvent(new CustomEvent('emptyTortillaButtonClick', { bubbles: true }));
      await page.waitForChanges();
      const panel = page.root!.querySelector<HTMLElement>('[data-part="link-panel"]')!;
      expect(panel).not.toBeNull();
      expect(panel.querySelector('[data-part="error"]')!.textContent).toContain('web address');
      expect(panel.querySelector('input')!.getAttribute('aria-invalid')).toBe('true');
    });

    it('the link panel never renders in plain mode', async () => {
      const page = await mount();
      await (page.root as any).applyFormat('link');
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="link-panel"]')).toBeNull();
    });

    it('passes the mention options, triggers, wording, placement and classes to the editor', async () => {
      const page = await mount(
        'rich-text mention-empty-text="Nobody" mention-status-template="{count} found" mention-class="m" mention-listbox-class="ml" mention-option-class="mo"',
      );
      (page.root as any).mentionOptions = [{ value: 'ana', label: 'Ana' }];
      (page.root as any).mentionTriggers = ['@', '#'];
      await page.waitForChanges();
      const rich = page.root!.querySelector('empty-tortilla-rich-text') as any;
      expect(rich.options).toEqual([{ value: 'ana', label: 'Ana' }]);
      expect(rich.triggers).toEqual(['@', '#']);
      expect(rich.emptyText).toBe('Nobody');
      expect(rich.statusTemplate).toBe('{count} found');
      expect(rich.popupPlacement).toBe('top-start');
      expect(rich.mentionClass).toBe('m');
      expect(rich.listboxClass).toBe('ml');
      expect(rich.optionClass).toBe('mo');
      (page.root as any).mentionPlacement = 'bottom-start';
      await page.waitForChanges();
      expect(rich.popupPlacement).toBe('bottom-start');
    });

    it('passes axe in rich mode', async () => {
      const page = await mount('rich-text show-count maxlength="500" placeholder="Write"');
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });
  });

  describe('focus, validity, status', () => {
    it('a Send click that went through puts focus back in the text box; a cancelled one does not', async () => {
      const page = await mount();
      const instance = page.rootInstance as { setFocus: () => Promise<void> };
      const focus = vi.spyOn(instance, 'setFocus');
      // mock-doc does not move document.activeElement on focus(): the text box holds it.
      Object.defineProperty(page.doc, 'activeElement', {
        configurable: true,
        get: () => control(page),
      });
      await type(page, 'Hi');
      page
        .root!.querySelector('[data-part="send"]')!
        .dispatchEvent(new CustomEvent('emptyTortillaButtonClick', { bubbles: true }));
      await page.waitForChanges();
      await new Promise((r) => setTimeout(r, 0));
      expect(focus).toHaveBeenCalledTimes(1);

      focus.mockClear();
      page.root!.addEventListener('emptyTortillaChatComposerSubmit', (e) => e.preventDefault());
      await type(page, 'Again');
      page
        .root!.querySelector('[data-part="send"]')!
        .dispatchEvent(new CustomEvent('emptyTortillaButtonClick', { bubbles: true }));
      await page.waitForChanges();
      await new Promise((r) => setTimeout(r, 0));
      expect(focus).not.toHaveBeenCalled();
    });

    it('the composed field is required only while text is what is missing', async () => {
      const page = await mount('required');
      const field = () => page.root!.querySelector<any>('empty-tortilla-textarea')!;
      expect(field().required).toBe(true);
      await attachFiles(page, [file('a.txt')]);
      expect(field().required).toBe(false);

      const rich = await mount('required rich-text');
      const editor = () => rich.root!.querySelector<any>('empty-tortilla-rich-text')!;
      expect(editor().required).toBe(true);
      await attachFiles(rich, [file('a.txt')]);
      expect(editor().required).toBe(false);
    });

    it('rich mode forwards a slotted label: the editor is named by it', async () => {
      const page = await mount('rich-text', '<span slot="label">To Ada</span>');
      const editor = page.root!.querySelector<HTMLElement>('[data-part="editor"]')!;
      const labelledby = editor.getAttribute('aria-labelledby')!;
      expect(labelledby).toBeTruthy();
      const label = page.root!.querySelector(`[id="${labelledby}"]`)!;
      expect(label.textContent).toContain('To Ada');
    });

    it('busy puts its label in a status region; idle empties it; the label is translatable', async () => {
      const page = await mount('busy-label="A enviar…"');
      const status = () => page.root!.querySelector('[data-part="send-status"]')!;
      expect(status().getAttribute('role')).toBe('status');
      expect(status().textContent).toBe('');
      page.root!.setAttribute('busy', '');
      await page.waitForChanges();
      expect(status().textContent).toBe('A enviar…');
      page.root!.removeAttribute('busy');
      await page.waitForChanges();
      expect(status().textContent).toBe('');
    });
  });

  it('passes axe', async () => {
    const page = await mount(
      'placeholder="Write a message" show-count maxlength="500"',
      '<button slot="toolbar" type="button">Bold</button>',
    );
    expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
  });
});

describe('normalizeLinkUrl', () => {
  it.each([
    ['https://tortilla.kitchen/menu', 'https://tortilla.kitchen/menu'],
    ['http://example.com', 'http://example.com'],
    ['tortilla.kitchen/menu?x=1', 'https://tortilla.kitchen/menu?x=1'],
    ['www.example.com', 'https://www.example.com'],
    ['mailto:ana@tortilla.kitchen', 'mailto:ana@tortilla.kitchen'],
    ['tel:+351 912', null],
    ['tel:+351912345678', 'tel:+351912345678'],
    ['  example.org  ', 'https://example.org'],
  ])('%s → %s', (raw, out) => {
    expect(normalizeLinkUrl(raw)).toBe(out);
  });

  it.each([
    'javascript:alert(1)',
    'not a url',
    'menu',
    '',
    'mailto:nobody',
    'data:text/html,x',
    'https://',
  ])('refuses %s', (raw) => {
    expect(normalizeLinkUrl(raw)).toBeNull();
  });
});
