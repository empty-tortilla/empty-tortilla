import { newSpecPage } from '@stencil/core/testing';
import { vi } from 'vitest';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaRichText } from './rich-text';
import { EmptyTortillaToolbar } from '../../interactive/toolbar/toolbar';
import { EmptyTortillaField } from '../field/field';
import { EmptyTortillaLabel } from '../label/label';
import { EmptyTortillaListbox } from '../listbox/listbox';

const COMPONENTS = [
  EmptyTortillaRichText,
  EmptyTortillaToolbar,
  EmptyTortillaField,
  EmptyTortillaLabel,
  EmptyTortillaListbox,
];

const TOOLBAR = `
  <button slot="toolbar" data-command="bold" id="bold">Bold</button>
  <button slot="toolbar" data-command="formatBlock" data-value="h2" id="h2">Heading</button>
`;

const make = (attrs = 'label="Description"', children = TOOLBAR) =>
  newSpecPage({
    components: COMPONENTS,
    html: `<empty-tortilla-rich-text ${attrs}>${children}</empty-tortilla-rich-text>`,
  });

const root = (page: any) =>
  page.root!.querySelector('[data-empty-tortilla-component-name="rich-text"]')!;
const editor = (page: any) => page.root!.querySelector('[data-part="editor"]') as HTMLElement;

describe('empty-tortilla-rich-text', () => {
  describe('rendering', () => {
    it('renders a labelled multiline textbox that is contenteditable', async () => {
      const page = await make();
      const ed = editor(page);
      expect(ed.getAttribute('role')).toBe('textbox');
      expect(ed.getAttribute('aria-multiline')).toBe('true');
      expect(ed.getAttribute('contenteditable')).toBe('true');
      const labelId = ed.getAttribute('aria-labelledby')!;
      expect(page.root!.querySelector(`#${labelId}`)!.textContent).toBe('Description');
      expect(root(page).getAttribute('data-state')).toBe('default');
    });

    it('wraps the toolbar slot in a composed toolbar with its own label', async () => {
      const page = await make('label="Body" toolbar-label="Mise en forme"');
      const tb = page.root!.querySelector('empty-tortilla-toolbar [role="toolbar"]')!;
      expect(tb.getAttribute('aria-label')).toBe('Mise en forme');
      expect(tb.querySelector('#bold')).not.toBeNull();
      expect(page.root!.querySelector('[data-part="toolbar"]')!.hasAttribute('hidden')).toBe(false);
    });

    it('hides the toolbar wrapper when nothing is slotted', async () => {
      const page = await make('label="Body"', '');
      expect(page.root!.querySelector('[data-part="toolbar"]')!.hasAttribute('hidden')).toBe(true);
    });

    it('pushes the value into the editor as markup, and marks empty', async () => {
      const page = await make('label="Body" value="<p>Hello <b>there</b></p>"');
      expect(editor(page).innerHTML).toBe('<p>Hello <b>there</b></p>');
      expect(editor(page).hasAttribute('data-empty')).toBe(false);
      page.rootInstance.value = '<p><br></p>';
      await page.waitForChanges();
      expect(editor(page).getAttribute('data-empty')).toBe('true');
    });

    it('shows the placeholder only while empty', async () => {
      const page = await make('label="Body" placeholder="Write something"');
      const ph = page.root!.querySelector<HTMLElement>('[data-part="placeholder"]')!;
      // Kept from being drawn by an inline `display: none`, never by `hidden` (the runtime
      // that places slotted nodes writes that attribute itself).
      expect(ph.style.display).not.toBe('none');
      expect(ph.textContent).toBe('Write something');
      page.rootInstance.value = '<p>x</p>';
      await page.waitForChanges();
      expect(ph.style.display).toBe('none');
      expect(ph.hasAttribute('hidden')).toBe(false);
    });
  });

  describe('editing', () => {
    it('reads the editor on input and emits it, then change on blur', async () => {
      const page = await make();
      const input = vi.fn();
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaRichTextInput', input);
      page.root!.addEventListener('emptyTortillaRichTextChange', change);
      const ed = editor(page);
      ed.innerHTML = '<p>typed</p>';
      ed.dispatchEvent(new Event('input', { bubbles: true }));
      await page.waitForChanges();
      expect(page.rootInstance.value).toBe('<p>typed</p>');
      expect(input.mock.calls[0][0].detail).toBe('<p>typed</p>');
      expect(change).not.toHaveBeenCalled();
      ed.dispatchEvent(new FocusEvent('blur'));
      expect(change).toHaveBeenCalledTimes(1);
      expect(change.mock.calls[0][0].detail).toBe('<p>typed</p>');
    });

    it('a toolbar control runs its command and keeps the selection', async () => {
      const page = await make();
      const exec = vi.fn();
      (document as any).execCommand = exec;
      const down = new Event('pointerdown', { bubbles: true, cancelable: true });
      page.root!.querySelector('#h2')!.dispatchEvent(down);
      // Cancelled, so the editor keeps focus and its selection.
      expect(down.defaultPrevented).toBe(true);
      (page.root!.querySelector('#h2') as HTMLElement).click();
      await page.waitForChanges();
      expect(exec).toHaveBeenCalledWith('formatBlock', false, 'h2');
    });

    it('a form reset restores the initial value', async () => {
      const page = await make('label="Body" value="<p>start</p>"');
      page.rootInstance.value = '<p>edited</p>';
      await page.waitForChanges();
      page.rootInstance.formResetCallback();
      await page.waitForChanges();
      expect(page.rootInstance.value).toBe('<p>start</p>');
      expect(editor(page).innerHTML).toBe('<p>start</p>');
    });
  });

  describe('value model', () => {
    it('starts from defaultValue, fires nothing at load or for a programmatic write', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: '<div id="w"></div>' });
      const seen: string[] = [];
      for (const name of ['emptyTortillaRichTextInput', 'emptyTortillaRichTextChange'])
        page.doc.addEventListener(name, () => seen.push(name));
      page.doc.getElementById('w')!.innerHTML =
        '<empty-tortilla-rich-text label="B" default-value="<p>start</p>"></empty-tortilla-rich-text>';
      await page.waitForChanges();
      const el = page.doc.querySelector('empty-tortilla-rich-text') as any;
      expect(el.value).toBe('<p>start</p>');
      el.value = '<p>set</p>';
      await page.waitForChanges();
      expect(el.querySelector('[data-part="editor"]').innerHTML).toBe('<p>set</p>');
      expect(seen).toEqual([]);
    });

    it('reset returns to defaultValue and fires Change only when the HTML changed', async () => {
      const page = await make('label="Body" default-value="<p>a</p>"');
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaRichTextChange', change);
      page.rootInstance.formResetCallback();
      expect(change).not.toHaveBeenCalled();
      page.rootInstance.value = '<p>b</p>';
      await page.waitForChanges();
      page.rootInstance.formResetCallback();
      await page.waitForChanges();
      expect(change).toHaveBeenCalledTimes(1);
      expect(change.mock.calls[0][0].detail).toBe('<p>a</p>');
      expect(editor(page).innerHTML).toBe('<p>a</p>');
    });

    it('a prevented Change puts back the HTML the editor had when focused', async () => {
      const page = await make('label="Body" value="<p>first</p>"');
      page.root!.addEventListener('emptyTortillaRichTextChange', (e) => e.preventDefault());
      const ed = editor(page);
      ed.dispatchEvent(new FocusEvent('focus'));
      ed.innerHTML = '<p>second</p>';
      ed.dispatchEvent(new Event('input', { bubbles: true }));
      ed.dispatchEvent(new FocusEvent('blur'));
      await page.waitForChanges();
      expect(page.rootInstance.value).toBe('<p>first</p>');
      expect(ed.innerHTML).toBe('<p>first</p>');
    });

    it('a restored state puts the HTML back, cleaned, with no event', async () => {
      const page = await make();
      const change = vi.fn();
      page.root!.addEventListener('emptyTortillaRichTextChange', change);
      page.rootInstance.formStateRestoreCallback(JSON.stringify(['<p onclick="x()">back</p>']));
      await page.waitForChanges();
      expect(page.rootInstance.value).toBe('<p>back</p>');
      expect(change).not.toHaveBeenCalled();
    });

    it('a host aria-label moves to the editor', async () => {
      const page = await make('aria-label="Notes"', '');
      expect(page.root!.hasAttribute('aria-label')).toBe(false);
      expect(editor(page).getAttribute('aria-label')).toBe('Notes');
    });

    it('takes triggers as a comma list and options as JSON in HTML', async () => {
      const page = await make(
        `label="B" triggers="@, #" options='[{"value":"ada","label":"Ada"}]'`,
        '',
      );
      expect(editor(page).getAttribute('aria-autocomplete')).toBe('list');
      expect((page.rootInstance as any).triggerChars).toEqual(['@', '#']);
    });

    it('words the option count with plural forms', async () => {
      const page = await make('label="B"', '');
      const text = (n: number) => (page.rootInstance as any).statusText(n);
      expect(text(1)).toBe('1 result available');
      expect(text(3)).toBe('3 results available');
    });
  });

  describe('format() (only editing commands, values checked)', () => {
    it('ignores commands outside the allowlist', async () => {
      const page = await make();
      const exec = vi.fn(() => true);
      (document as any).execCommand = exec;
      await page.rootInstance.format('insertBrOnReturn', 'x');
      await page.rootInstance.format('contentReadOnly', 'true');
      expect(exec).not.toHaveBeenCalled();
    });

    it('sanitises insertHTML markup and refuses unsafe URLs and blocks', async () => {
      const page = await make();
      const exec = vi.fn(() => true);
      (document as any).execCommand = exec;
      await page.rootInstance.format('insertHTML', '<img src=x onerror="alert(1)"><b>ok</b>');
      expect(exec).toHaveBeenLastCalledWith('insertHTML', false, '<b>ok</b>');
      exec.mockClear();
      await page.rootInstance.format('createLink', 'javascript:alert(1)');
      await page.rootInstance.format('insertImage', 'javascript:alert(1)');
      await page.rootInstance.format('formatBlock', 'script');
      expect(exec).not.toHaveBeenCalled();
      await page.rootInstance.format('createLink', 'https://example.com');
      expect(exec).toHaveBeenLastCalledWith('createLink', false, 'https://example.com');
    });

    it('a toolbar control naming insertHTML goes through the sanitiser too', async () => {
      const page = await make(
        'label="B"',
        `<button slot="toolbar" data-command="insertHTML" data-value='<img src=x onerror="alert(1)">' id="evil">x</button>`,
      );
      const exec = vi.fn(() => true);
      (document as any).execCommand = exec;
      (page.root!.querySelector('#evil') as HTMLElement).click();
      await page.waitForChanges();
      // Nothing left to insert once the image is gone.
      expect(exec).not.toHaveBeenCalled();
    });

    it('sanitizeOptions extends the allowlist (an uploaded image)', async () => {
      const page = await make(
        `label="B" sanitize-options='{"allowedTags":["p","img"],"allowedAttributes":{"img":["src","alt"]}}'`,
        '',
      );
      page.rootInstance.value = '<p>a</p><img src="https://x.y/i.png" alt="i" onerror="x()">';
      await page.waitForChanges();
      expect(page.rootInstance.value).toBe('<p>a</p><img src="https://x.y/i.png" alt="i">');
    });
  });

  describe('locked states', () => {
    it('readonly turns editing off and keeps the content', async () => {
      const page = await make('label="Body" readonly value="<p>fixed</p>"');
      expect(editor(page).getAttribute('contenteditable')).toBe('false');
      expect(editor(page).getAttribute('aria-readonly')).toBe('true');
      expect(root(page).getAttribute('data-state')).toBe('readonly');
    });

    it('disabled takes the editor out of the tab order', async () => {
      const page = await make('label="Body" disabled');
      expect(editor(page).getAttribute('tabindex')).toBe('-1');
      expect(editor(page).getAttribute('aria-disabled')).toBe('true');
    });

    it('a toolbar command is ignored while locked', async () => {
      const page = await make('label="Body" readonly');
      const exec = vi.fn();
      (document as any).execCommand = exec;
      (page.root!.querySelector('#bold') as HTMLElement).click();
      expect(exec).not.toHaveBeenCalled();
    });
  });

  describe('locked toolbar controls', () => {
    const CONTROLS = `
      <button slot="toolbar" data-command="bold" id="bold">Bold</button>
      <span slot="toolbar" role="button" tabindex="0" data-command="italic" id="italic">Italic</span>
      <button slot="toolbar" data-command="underline" id="own" disabled>Underline</button>
    `;
    const q = (page: any, sel: string) => page.root!.querySelector(sel) as HTMLElement;

    it('disabled marks every control unavailable, and re-enabling gives back only what it took', async () => {
      const page = await make('label="Body" disabled', CONTROLS);
      expect(q(page, '#bold').hasAttribute('disabled')).toBe(true);
      expect(q(page, '#italic').getAttribute('aria-disabled')).toBe('true');
      expect(q(page, '#own').hasAttribute('disabled')).toBe(true);
      page.root!.removeAttribute('disabled');
      await page.waitForChanges();
      expect(q(page, '#bold').hasAttribute('disabled')).toBe(false);
      expect(q(page, '#italic').hasAttribute('aria-disabled')).toBe(false);
      // The consumer disabled this one itself: it stays disabled.
      expect(q(page, '#own').hasAttribute('disabled')).toBe(true);
    });

    it('readonly marks the controls aria-disabled (still focusable)', async () => {
      const page = await make('label="Body" readonly', CONTROLS);
      expect(q(page, '#bold').getAttribute('aria-disabled')).toBe('true');
      expect(q(page, '#bold').hasAttribute('disabled')).toBe(false);
      page.root!.removeAttribute('readonly');
      await page.waitForChanges();
      expect(q(page, '#bold').hasAttribute('aria-disabled')).toBe(false);
    });

    it('a re-render while locked writes nothing to the controls (the toolbar watches them)', async () => {
      const page = await make('label="Body" disabled', CONTROLS);
      const bold = q(page, '#bold');
      const italic = q(page, '#italic');
      const writes = [
        vi.spyOn(bold, 'setAttribute'),
        vi.spyOn(bold, 'removeAttribute'),
        vi.spyOn(italic, 'setAttribute'),
        vi.spyOn(italic, 'removeAttribute'),
      ];
      page.rootInstance.placeholder = 'Re-render';
      await page.waitForChanges();
      for (const spy of writes) expect(spy).not.toHaveBeenCalled();
      expect(bold.hasAttribute('disabled')).toBe(true);
      expect(italic.getAttribute('aria-disabled')).toBe('true');
    });

    it('disabled to readonly swaps a button from disabled to aria-disabled', async () => {
      const page = await make('label="Body" disabled', CONTROLS);
      page.root!.removeAttribute('disabled');
      page.root!.setAttribute('readonly', '');
      await page.waitForChanges();
      expect(q(page, '#bold').hasAttribute('disabled')).toBe(false);
      expect(q(page, '#bold').getAttribute('aria-disabled')).toBe('true');
      expect(q(page, '#own').hasAttribute('disabled')).toBe(true);
    });
  });

  describe('pressed state', () => {
    it('only toggle commands carry aria-pressed; formatBlock compares its value', async () => {
      const page = await make(
        'label="Body"',
        `<button slot="toolbar" data-command="bold" id="bold">Bold</button>
         <button slot="toolbar" data-command="undo" id="undo">Undo</button>
         <button slot="toolbar" data-command="formatBlock" data-value="h2" id="h2">Heading</button>`,
      );
      (document as any).queryCommandState = (c: string) => c === 'bold';
      (document as any).queryCommandValue = (c: string) => (c === 'formatBlock' ? '<H2>' : '');
      editor(page).dispatchEvent(new FocusEvent('focus'));
      await page.waitForChanges();
      expect(page.root!.querySelector('#bold')!.getAttribute('aria-pressed')).toBe('true');
      expect(page.root!.querySelector('#undo')!.hasAttribute('aria-pressed')).toBe(false);
      expect(page.root!.querySelector('#h2')!.getAttribute('aria-pressed')).toBe('true');
      (document as any).queryCommandValue = () => 'p';
      editor(page).dispatchEvent(new FocusEvent('focus'));
      expect(page.root!.querySelector('#h2')!.getAttribute('aria-pressed')).toBe('false');
    });
  });

  describe('label, helper and error chrome (composed field)', () => {
    it('a slotted label names the editor; slotted helper and error are described', async () => {
      const page = await make(
        'invalid required',
        `<span slot="label">Notes</span><span slot="helper">Be brief</span><span slot="error">Too long</span>`,
      );
      const ed = editor(page);
      const labelId = ed.getAttribute('aria-labelledby')!;
      expect(page.root!.querySelector(`[id="${labelId}"]`)!.textContent).toContain('Notes');
      const described = ed.getAttribute('aria-describedby')!.split(' ');
      const helper = page.root!.querySelector('[data-part="helper"]')!;
      const error = page.root!.querySelector('[data-part="error"]')!;
      expect(helper.textContent).toContain('Be brief');
      expect(error.textContent).toContain('Too long');
      expect(described).toContain(helper.id);
      expect(described).toContain(error.id);
      expect(page.root!.querySelector('[data-part="required-indicator"]')).not.toBeNull();
    });

    it('with no label, the editor keeps its aria-label and no label renders', async () => {
      const page = await make('aria-label="Body" required', '');
      expect(editor(page).getAttribute('aria-label')).toBe('Body');
      expect(editor(page).hasAttribute('aria-labelledby')).toBe(false);
      expect(page.root!.querySelector('[data-part="required-indicator"]')).toBeNull();
    });
  });

  describe('validity and errors', () => {
    it('shows the error when invalid', async () => {
      const page = await make('label="Body" invalid error-text="Say something"');
      expect(page.root!.querySelector('[data-part="error"]')!.getAttribute('role')).toBe('alert');
      expect(editor(page).getAttribute('aria-invalid')).toBe('true');
      expect(root(page).getAttribute('data-state')).toBe('invalid');
    });
  });

  describe('mentions', () => {
    it('renders no list wiring without options, and a hidden listbox with them', async () => {
      const page = await make();
      const editor = page.root!.querySelector('[data-part="editor"]')!;
      expect(editor.hasAttribute('aria-controls')).toBe(false);
      expect(editor.hasAttribute('aria-autocomplete')).toBe(false);
      (page.root as any).options = [{ value: 'ada', label: 'Ada Lovelace' }];
      await page.waitForChanges();
      expect(editor.getAttribute('aria-autocomplete')).toBe('list');
      const box = page.root!.querySelector('[data-part="listbox"]')!;
      const listbox = box.querySelector('[role="listbox"]')!;
      expect(editor.getAttribute('aria-controls')).toBe(listbox.id);
      expect(box.hasAttribute('hidden')).toBe(true);
      expect(page.root!.querySelector('[data-part="status"]')!.textContent).toBe('');
    });

    it("words the option count in the locale's digits", async () => {
      const page = await make('label="C" locale="ar-EG"');
      expect((page.rootInstance as any).statusText(3)).toBe(
        `${(3).toLocaleString('ar-EG')} results available`,
      );
    });

    it('a click on a chip reports its trigger, value and label', async () => {
      const page = await make(
        'label="C" value="<p>Hi <span data-part=&quot;mention&quot; data-trigger=&quot;@&quot; data-value=&quot;ada&quot; contenteditable=&quot;false&quot;>@Ada</span> there</p>"',
      );
      const click = vi.fn();
      page.root!.addEventListener('emptyTortillaRichTextMentionClick', click);
      const chip = page.root!.querySelector<HTMLElement>('[data-part="mention"]')!;
      chip.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(click).toHaveBeenCalledTimes(1);
      expect(click.mock.calls[0][0].detail).toMatchObject({
        trigger: '@',
        value: 'ada',
        label: '@Ada',
      });
      expect(click.mock.calls[0][0].detail.element).toBe(chip);
      // Plain text in the editor is not a chip.
      page
        .root!.querySelector('[data-part="editor"] p')!
        .dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(click).toHaveBeenCalledTimes(1);
    });

    it('insertHtml() is ignored while locked', async () => {
      const page = await make('readonly value="<p>x</p>"');
      const input = vi.fn();
      page.root!.addEventListener('emptyTortillaRichTextInput', input);
      await page.rootInstance.insertHtml('<b>y</b>');
      expect(input).not.toHaveBeenCalled();
      expect(page.root!.querySelector('[data-part="editor"]')!.innerHTML).toBe('<p>x</p>');
    });
  });

  describe('sanitising', () => {
    it('cleans a value set from outside, and what the editor produces', async () => {
      const page = await make(
        'label="Body" value="<p onclick=alert(1)>hi<script>alert(1)</script></p>"',
      );
      expect(page.rootInstance.value).toBe('<p>hi</p>');
      expect(editor(page).innerHTML).toBe('<p>hi</p>');
      const input = vi.fn();
      page.root!.addEventListener('emptyTortillaRichTextInput', input);
      const ed = editor(page);
      ed.innerHTML = '<p style="color:red">typed <a href="javascript:x">l</a></p>';
      ed.dispatchEvent(new Event('input', { bubbles: true }));
      await page.waitForChanges();
      expect(page.rootInstance.value).toBe('<p>typed <a>l</a></p>');
      expect(ed.innerHTML).toBe('<p>typed <a>l</a></p>');
      expect(input.mock.calls[0][0].detail).toBe('<p>typed <a>l</a></p>');
      page.rootInstance.value = '<p>ok</p><iframe src="x"></iframe>';
      await page.waitForChanges();
      expect(page.rootInstance.value).toBe('<p>ok</p>');
    });

    it('insertHtml() and a paste go through the allowlist first', async () => {
      const page = await make();
      const exec = vi.fn();
      (document as any).execCommand = exec;
      await page.rootInstance.insertHtml('<b onmouseover="x()">bold</b><script>1</script>');
      expect(exec).toHaveBeenCalledWith('insertHTML', false, '<b>bold</b>');
      const data = { getData: (t: string) => (t === 'text/html' ? '<i onclick="x">i</i>' : 'i') };
      const paste = new Event('paste', { bubbles: true, cancelable: true }) as any;
      paste.clipboardData = data;
      editor(page).dispatchEvent(paste);
      expect(paste.defaultPrevented).toBe(true);
      expect(exec).toHaveBeenLastCalledWith('insertHTML', false, '<i>i</i>');
    });

    it('sanitize="false" leaves the markup alone', async () => {
      const page = await make('label="Body" sanitize="false" value="<p style=\'color:red\'>x</p>"');
      expect(page.rootInstance.value).toBe("<p style='color:red'>x</p>");
    });
  });

  describe('accessibility', () => {
    it('passes axe', async () => {
      const page = await make('label="Body" helper-text="Markdown is not supported"');
      expect((await axe(page.root as HTMLElement)).violations).toEqual([]);
    });
  });
});
