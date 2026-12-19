import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaFileUpload } from './file-upload';
import { EmptyTortillaField } from '../field/field';
import { EmptyTortillaChip } from '../../display/chip/chip';
import { EmptyTortillaLabel } from '../label/label';

const COMPONENTS = [
  EmptyTortillaFileUpload,
  EmptyTortillaLabel,
  EmptyTortillaField,
  EmptyTortillaChip,
];

async function makePage(html: string) {
  return newSpecPage({ components: COMPONENTS, html });
}

function makeFile(name: string, type: string, size: number): File {
  const buf = new Uint8Array(size);
  return new File([buf], name, { type });
}

describe('empty-tortilla-file-upload', () => {
  // ── Rendering ────────────────────────────────────────────────────────────

  describe('rendering', () => {
    it('renders a root selectable by component name', async () => {
      const page = await makePage(`<empty-tortilla-file-upload></empty-tortilla-file-upload>`);
      expect(
        page.root!.querySelector('[data-empty-tortilla-component-name="file-upload"]'),
      ).not.toBeNull();
    });

    it('renders dropzone as a real <button type="button">', async () => {
      const page = await makePage(`<empty-tortilla-file-upload></empty-tortilla-file-upload>`);
      const dz = page.root!.querySelector('[data-part="dropzone"]')!;
      expect(dz.tagName).toBe('BUTTON');
      expect(dz.getAttribute('type')).toBe('button');
    });

    it('dropzone has aria-label="Upload files" when no label prop', async () => {
      const page = await makePage(`<empty-tortilla-file-upload></empty-tortilla-file-upload>`);
      const dz = page.root!.querySelector('[data-part="dropzone"]')!;
      expect(dz.getAttribute('aria-label')).toBe('Upload files');
    });

    it('renders label when label prop is set', async () => {
      const page = await makePage(
        `<empty-tortilla-file-upload label="My Files"></empty-tortilla-file-upload>`,
      );
      const label = page.root!.querySelector('label')!;
      expect(label).not.toBeNull();
      expect(label.textContent).toBe('My Files');
    });

    it('label htmlFor points at the dropzone id when label is set', async () => {
      const page = await makePage(
        `<empty-tortilla-file-upload label="Upload"></empty-tortilla-file-upload>`,
      );
      const label = page.root!.querySelector('label')!;
      const dz = page.root!.querySelector('[data-part="dropzone"]')!;
      expect(label.getAttribute('for')).toBe(dz.id);
      expect(dz.hasAttribute('aria-label')).toBe(false);
    });

    it('renders helper text when helperText is set', async () => {
      const page = await makePage(
        `<empty-tortilla-file-upload helper-text="Max 5 MB"></empty-tortilla-file-upload>`,
      );
      expect(page.root!.querySelector('[data-part="helper"]')!.textContent).toBe('Max 5 MB');
    });

    it('does not render error when invalid is false', async () => {
      const page = await makePage(
        `<empty-tortilla-file-upload error-text="Error"></empty-tortilla-file-upload>`,
      );
      expect(page.root!.querySelector('[data-part="error"]')).toBeNull();
    });

    it('renders error with role="alert" when invalid=true and errorText is set', async () => {
      const page = await makePage(
        `<empty-tortilla-file-upload invalid error-text="Too large"></empty-tortilla-file-upload>`,
      );
      const err = page.root!.querySelector('[data-part="error"]')!;
      expect(err).not.toBeNull();
      expect(err.getAttribute('role')).toBe('alert');
      expect(err.textContent).toBe('Too large');
    });

    it('does not render file-list when empty', async () => {
      const page = await makePage(`<empty-tortilla-file-upload></empty-tortilla-file-upload>`);
      expect(page.root!.querySelector('[data-part="file-list"]')).toBeNull();
    });

    it('hidden input has type="file" and is aria-hidden', async () => {
      const page = await makePage(`<empty-tortilla-file-upload></empty-tortilla-file-upload>`);
      const input = page.root!.querySelector('input[type="file"]')!;
      expect(input).not.toBeNull();
      expect(input.getAttribute('aria-hidden')).toBe('true');
    });

    it('hidden input has accept attribute when accept prop is set', async () => {
      const page = await makePage(
        `<empty-tortilla-file-upload accept="image/*"></empty-tortilla-file-upload>`,
      );
      const input = page.root!.querySelector('input[type="file"]')!;
      expect(input.getAttribute('accept')).toBe('image/*');
    });

    it('hidden input has multiple attribute when multiple=true', async () => {
      const page = await makePage(
        `<empty-tortilla-file-upload multiple></empty-tortilla-file-upload>`,
      );
      const input = page.root!.querySelector('input[type="file"]')!;
      expect(input.hasAttribute('multiple')).toBe(true);
    });
  });

  // ── State attributes ─────────────────────────────────────────────────────

  describe('state attributes', () => {
    it('root has data-state="default" by default', async () => {
      const page = await makePage(`<empty-tortilla-file-upload></empty-tortilla-file-upload>`);
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="file-upload"]')!
          .getAttribute('data-state'),
      ).toBe('default');
    });

    it('root has data-state="disabled" when disabled', async () => {
      const page = await makePage(
        `<empty-tortilla-file-upload disabled></empty-tortilla-file-upload>`,
      );
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="file-upload"]')!
          .getAttribute('data-state'),
      ).toBe('disabled');
    });

    it('root has data-state="invalid" when invalid and not disabled', async () => {
      const page = await makePage(
        `<empty-tortilla-file-upload invalid></empty-tortilla-file-upload>`,
      );
      expect(
        page
          .root!.querySelector('[data-empty-tortilla-component-name="file-upload"]')!
          .getAttribute('data-state'),
      ).toBe('invalid');
    });

    it('dropzone has the native disabled attribute when disabled', async () => {
      const page = await makePage(
        `<empty-tortilla-file-upload disabled></empty-tortilla-file-upload>`,
      );
      const dz = page.root!.querySelector('[data-part="dropzone"]') as HTMLButtonElement;
      expect(dz.hasAttribute('disabled')).toBe(true);
    });

    it('dropzone is not disabled when not disabled', async () => {
      const page = await makePage(`<empty-tortilla-file-upload></empty-tortilla-file-upload>`);
      const dz = page.root!.querySelector('[data-part="dropzone"]') as HTMLButtonElement;
      expect(dz.hasAttribute('disabled')).toBe(false);
    });
  });

  // ── processFiles / accept filtering ──────────────────────────────────────

  describe('processFiles', () => {
    it('accepts files when no constraints set', async () => {
      const page = await makePage(`<empty-tortilla-file-upload></empty-tortilla-file-upload>`);
      const comp = page.rootInstance as EmptyTortillaFileUpload;
      const file = makeFile('test.txt', 'text/plain', 100);
      (comp as any).processFiles([file]);
      await page.waitForChanges();
      expect((comp as any).files).toHaveLength(1);
    });

    it('rejects files exceeding maxSize', async () => {
      const page = await makePage(
        `<empty-tortilla-file-upload max-size="1000"></empty-tortilla-file-upload>`,
      );
      const comp = page.rootInstance as EmptyTortillaFileUpload;
      const rejected: any[] = [];
      (page.root as any).addEventListener('emptyTortillaFileUploadReject', (e: CustomEvent) =>
        rejected.push(e.detail),
      );
      const bigFile = makeFile('big.txt', 'text/plain', 2000);
      (comp as any).processFiles([bigFile]);
      await page.waitForChanges();
      expect((comp as any).files).toHaveLength(0);
      expect(rejected[0]).toEqual(expect.arrayContaining([{ file: bigFile, reason: 'size' }]));
    });

    it('rejects files not matching accept type', async () => {
      const page = await makePage(
        `<empty-tortilla-file-upload accept="image/*"></empty-tortilla-file-upload>`,
      );
      const comp = page.rootInstance as EmptyTortillaFileUpload;
      const rejected: any[] = [];
      (page.root as any).addEventListener('emptyTortillaFileUploadReject', (e: CustomEvent) =>
        rejected.push(e.detail),
      );
      const textFile = makeFile('test.txt', 'text/plain', 100);
      (comp as any).processFiles([textFile]);
      await page.waitForChanges();
      expect((comp as any).files).toHaveLength(0);
      expect(rejected[0]).toEqual(expect.arrayContaining([{ file: textFile, reason: 'type' }]));
    });

    it('accepts images when accept="image/*"', async () => {
      const page = await makePage(
        `<empty-tortilla-file-upload accept="image/*"></empty-tortilla-file-upload>`,
      );
      const comp = page.rootInstance as EmptyTortillaFileUpload;
      const img = makeFile('photo.png', 'image/png', 500);
      (comp as any).processFiles([img]);
      await page.waitForChanges();
      expect((comp as any).files).toHaveLength(1);
    });

    it('accepts files matching extension accept', async () => {
      const page = await makePage(
        `<empty-tortilla-file-upload accept=".pdf"></empty-tortilla-file-upload>`,
      );
      const comp = page.rootInstance as EmptyTortillaFileUpload;
      const pdf = makeFile('doc.pdf', 'application/pdf', 200);
      (comp as any).processFiles([pdf]);
      await page.waitForChanges();
      expect((comp as any).files).toHaveLength(1);
    });

    it('in single mode, only first accepted file is kept', async () => {
      const page = await makePage(`<empty-tortilla-file-upload></empty-tortilla-file-upload>`);
      const comp = page.rootInstance as EmptyTortillaFileUpload;
      const f1 = makeFile('a.txt', 'text/plain', 10);
      const f2 = makeFile('b.txt', 'text/plain', 10);
      (comp as any).processFiles([f1, f2]);
      await page.waitForChanges();
      expect((comp as any).files).toHaveLength(1);
      expect((comp as any).files[0].name).toBe('a.txt');
    });

    it('in multiple mode, files accumulate', async () => {
      const page = await makePage(
        `<empty-tortilla-file-upload multiple></empty-tortilla-file-upload>`,
      );
      const comp = page.rootInstance as EmptyTortillaFileUpload;
      const f1 = makeFile('a.txt', 'text/plain', 10);
      (comp as any).processFiles([f1]);
      await page.waitForChanges();
      const f2 = makeFile('b.txt', 'text/plain', 10);
      (comp as any).processFiles([f2]);
      await page.waitForChanges();
      expect((comp as any).files).toHaveLength(2);
    });

    it('multiple mode respects maxFiles', async () => {
      const page = await makePage(
        `<empty-tortilla-file-upload multiple max-files="2"></empty-tortilla-file-upload>`,
      );
      const comp = page.rootInstance as EmptyTortillaFileUpload;
      const rejected: any[] = [];
      (page.root as any).addEventListener('emptyTortillaFileUploadReject', (e: CustomEvent) =>
        rejected.push(e.detail),
      );
      const files = [
        makeFile('a.txt', 'text/plain', 10),
        makeFile('b.txt', 'text/plain', 10),
        makeFile('c.txt', 'text/plain', 10),
      ];
      (comp as any).processFiles(files);
      await page.waitForChanges();
      expect((comp as any).files).toHaveLength(2);
      expect(rejected[0]).toEqual(expect.arrayContaining([{ file: files[2], reason: 'count' }]));
    });

    it('emits emptyTortillaFileUploadChange with accepted files', async () => {
      const page = await makePage(`<empty-tortilla-file-upload></empty-tortilla-file-upload>`);
      const comp = page.rootInstance as EmptyTortillaFileUpload;
      const changes: any[] = [];
      (page.root as any).addEventListener('emptyTortillaFileUploadChange', (e: CustomEvent) =>
        changes.push(e.detail),
      );
      const f = makeFile('img.png', 'image/png', 50);
      (comp as any).processFiles([f]);
      await page.waitForChanges();
      expect(changes[0]).toEqual([f]);
    });
  });

  // ── Public API ───────────────────────────────────────────────────────────

  describe('public API', () => {
    it('clearFiles removes all files and, as a programmatic write, emits nothing', async () => {
      const page = await makePage(
        `<empty-tortilla-file-upload multiple></empty-tortilla-file-upload>`,
      );
      const comp = page.rootInstance as EmptyTortillaFileUpload;
      (comp as any).value = [makeFile('a.txt', 'text/plain', 10)];
      const changes: any[] = [];
      (page.root as any).addEventListener('emptyTortillaFileUploadChange', (e: CustomEvent) =>
        changes.push(e.detail),
      );
      await comp.clearFiles();
      await page.waitForChanges();
      expect((comp as any).files).toHaveLength(0);
      expect(changes).toEqual([]);
    });

    it('getFiles returns a copy of current files', async () => {
      const page = await makePage(
        `<empty-tortilla-file-upload multiple></empty-tortilla-file-upload>`,
      );
      const comp = page.rootInstance as EmptyTortillaFileUpload;
      const f = makeFile('a.txt', 'text/plain', 10);
      (comp as any).value = [f];
      const result = await comp.getFiles();
      expect(result).toEqual([f]);
      result.pop();
      expect((comp as any).files).toHaveLength(1);
    });
  });

  // ── File list rendering ──────────────────────────────────────────────────

  describe('file list', () => {
    it('renders file-list ul when files present', async () => {
      const page = await makePage(`<empty-tortilla-file-upload></empty-tortilla-file-upload>`);
      const comp = page.rootInstance as EmptyTortillaFileUpload;
      (comp as any).value = [makeFile('doc.pdf', 'application/pdf', 2048)];
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="file-list"]')).not.toBeNull();
    });

    it('renders file-item with file-name and file-size', async () => {
      const page = await makePage(`<empty-tortilla-file-upload></empty-tortilla-file-upload>`);
      const comp = page.rootInstance as EmptyTortillaFileUpload;
      (comp as any).value = [makeFile('report.pdf', 'application/pdf', 1536)];
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="file-name"]')!.textContent).toBe('report.pdf');
      expect(page.root!.querySelector('[data-part="file-size"]')!.textContent).toBe('1.5 kB');
    });

    it('the file name carries its full text as a title, for a stylesheet that truncates it', async () => {
      const page = await makePage(`<empty-tortilla-file-upload></empty-tortilla-file-upload>`);
      const comp = page.rootInstance as EmptyTortillaFileUpload;
      const name = 'floor-plan-with-a-very-long-name-for-the-new-kitchen.pdf';
      (comp as any).value = [makeFile(name, 'application/pdf', 1536)];
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="file-name"]')!.getAttribute('title')).toBe(name);
    });

    it('each file row is a removable chip whose button is named "Remove {filename}"', async () => {
      const page = await makePage(`<empty-tortilla-file-upload></empty-tortilla-file-upload>`);
      const comp = page.rootInstance as EmptyTortillaFileUpload;
      (comp as any).value = [makeFile('photo.jpg', 'image/jpeg', 100)];
      await page.waitForChanges();
      const btn = page.root!.querySelector('[data-part="file-item"] [data-part="close-button"]')!;
      expect(btn.getAttribute('aria-label')).toBe('Remove photo.jpg');
    });
  });

  // ── formatSize ───────────────────────────────────────────────────────────

  describe('formatSize', () => {
    it('formats bytes', async () => {
      const page = await makePage(`<empty-tortilla-file-upload></empty-tortilla-file-upload>`);
      const comp = page.rootInstance as any;
      expect(comp.formatSize(512)).toBe('512 bytes');
    });

    it('formats kilobytes', async () => {
      const page = await makePage(`<empty-tortilla-file-upload></empty-tortilla-file-upload>`);
      const comp = page.rootInstance as any;
      expect(comp.formatSize(2048)).toBe('2 kB');
    });

    it('formats megabytes', async () => {
      const page = await makePage(`<empty-tortilla-file-upload></empty-tortilla-file-upload>`);
      const comp = page.rootInstance as any;
      expect(comp.formatSize(1.5 * 1024 * 1024)).toBe('1.5 MB');
    });
  });

  // ── Accessibility ────────────────────────────────────────────────────────

  describe('accessibility', () => {
    it('axe passes — default', async () => {
      const page = await makePage(
        `<empty-tortilla-file-upload label="Upload"></empty-tortilla-file-upload>`,
      );
      const results = await axe(page.root!);
      expect(results.violations).toEqual([]);
    });

    it('axe passes — disabled', async () => {
      const page = await makePage(
        `<empty-tortilla-file-upload label="Upload" disabled></empty-tortilla-file-upload>`,
      );
      const results = await axe(page.root!);
      expect(results.violations).toEqual([]);
    });

    it('axe passes — invalid with errorText', async () => {
      const page = await makePage(
        `<empty-tortilla-file-upload label="Upload" invalid error-text="File too large"></empty-tortilla-file-upload>`,
      );
      const results = await axe(page.root!);
      expect(results.violations).toEqual([]);
    });
  });
  describe('form-level disable', () => {
    // These components are form-associated only so the platform hands them
    // formDisabledCallback — the single way a custom element learns it sits inside a
    // disabled <fieldset>. The group's disable stays out of the `disabled` prop, so it
    // can be released again.
    it('applies and then releases a disable coming from the form', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-file-upload label="Attachments"></empty-tortilla-file-upload>`,
      });
      const instance = page.rootInstance as { formDisabledCallback(disabled: boolean): void };

      instance.formDisabledCallback(true);
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-state="disabled"]')).not.toBeNull();
      expect(page.root!.hasAttribute('disabled')).toBe(false);

      instance.formDisabledCallback(false);
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-state="disabled"]')).toBeNull();
    });
  });

  const norm = (t: string | null | undefined) => (t ?? '').replace(/\s/g, ' ');
  describe('number formatting', () => {
    it('formats sizes with Intl units in the locale', async () => {
      const page = await newSpecPage({
        components: [
          EmptyTortillaFileUpload,
          EmptyTortillaField,
          EmptyTortillaChip,
          EmptyTortillaLabel,
        ],
        html: `<empty-tortilla-file-upload label="Files"></empty-tortilla-file-upload>`,
      });
      const inst = page.rootInstance as any;
      expect(norm(inst.formatSize(1536))).toBe('1.5 kB');
      inst.locale = 'de-DE';
      expect(norm(inst.formatSize(2 * 1024 * 1024))).toBe('2 MB');
      inst.sizeFormat = { maximumFractionDigits: 0 };
      expect(norm(inst.formatSize(1536))).toBe('2 kB');
    });
  });

  describe('without a dropzone', () => {
    it('show-dropzone false renders only the list; addFiles and openPicker drive it', async () => {
      const page = await makePage(
        `<empty-tortilla-file-upload multiple accept=".txt" max-files="2"></empty-tortilla-file-upload>`,
      );
      const host = page.root as any;
      host.showDropzone = false;
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="dropzone"]')).toBeNull();
      expect(page.root!.querySelector('empty-tortilla-field')).toBeNull();

      const changes: File[][] = [];
      const rejects: unknown[] = [];
      page.root!.addEventListener('emptyTortillaFileUploadChange', (e: any) =>
        changes.push(e.detail),
      );
      page.root!.addEventListener('emptyTortillaFileUploadReject', (e: any) =>
        rejects.push(e.detail),
      );
      await host.addFiles([
        makeFile('a.txt', 'text/plain', 3),
        makeFile('b.png', 'image/png', 3),
        makeFile('c.txt', 'text/plain', 3),
        makeFile('d.txt', 'text/plain', 3),
      ]);
      await page.waitForChanges();
      // Same checks as a drop: the .png is refused by type, the fourth by max-files.
      expect(changes.at(-1)!.map((f) => f.name)).toEqual(['a.txt', 'c.txt']);
      expect(rejects).toHaveLength(1);
      expect(page.root!.querySelectorAll('[data-part="file-item"]')).toHaveLength(2);

      const input = page.root!.querySelector<HTMLInputElement>('input[type="file"]')!;
      let opened = 0;
      input.click = () => {
        opened += 1;
      };
      await host.openPicker();
      expect(opened).toBe(1);

      host.disabled = true;
      await page.waitForChanges();
      await host.openPicker();
      await host.addFiles([makeFile('e.txt', 'text/plain', 3)]);
      expect(opened).toBe(1);
      expect(changes).toHaveLength(1);
    });
  });

  // ── Announcements, status, per-file state ─────────────────

  describe('announcements, status and upload state', () => {
    const announcer = (page: { root?: Element | null }) =>
      page.root!.querySelector('[data-part="announcer"]')!;

    it('the announcer is a polite, atomic status region', async () => {
      const page = await makePage(`<empty-tortilla-file-upload></empty-tortilla-file-upload>`);
      const a = announcer(page);
      expect(a.getAttribute('role')).toBe('status');
      expect(a.getAttribute('aria-live')).toBe('polite');
      expect(a.getAttribute('aria-atomic')).toBe('true');
    });

    it('announces entering and leaving the drop zone', async () => {
      const page = await makePage(`<empty-tortilla-file-upload></empty-tortilla-file-upload>`);
      const zone = page.root!.querySelector('[data-part="dropzone"]')!;
      zone.dispatchEvent(new Event('dragover'));
      await page.waitForChanges();
      expect(announcer(page).textContent).toBe('Entered drop zone');
      zone.dispatchEvent(new Event('dragleave'));
      await page.waitForChanges();
      expect(announcer(page).textContent).toBe('Left drop zone');
    });

    it('announces one file by name, several by count and names', async () => {
      const page = await makePage(
        `<empty-tortilla-file-upload multiple></empty-tortilla-file-upload>`,
      );
      const host = page.root as any;
      await host.addFiles([makeFile('a.txt', 'text/plain', 1)]);
      await page.waitForChanges();
      expect(announcer(page).textContent).toBe('a.txt added');
      await host.addFiles([makeFile('b.txt', 'text/plain', 1), makeFile('c.txt', 'text/plain', 1)]);
      await page.waitForChanges();
      expect(announcer(page).textContent).toBe('2 files added: b.txt and c.txt');
    });

    it('announces each rejection with its reason', async () => {
      const page = await makePage(
        `<empty-tortilla-file-upload multiple accept="image/*" max-size="10" max-files="1"></empty-tortilla-file-upload>`,
      );
      const host = page.root as any;
      await host.addFiles([
        makeFile('a.png', 'image/png', 1),
        makeFile('b.txt', 'text/plain', 1),
        makeFile('big.png', 'image/png', 100),
        makeFile('c.png', 'image/png', 1),
      ]);
      await page.waitForChanges();
      const text = announcer(page).textContent!;
      expect(text).toContain('a.png added');
      expect(text).toContain('b.txt not added: file type not accepted');
      expect(text).toMatch(/big\.png not added: larger than 10/);
      expect(text).toContain('c.png not added: no more than 1 file');
    });

    it('announces a removal, and re-announces an identical phrase', async () => {
      const page = await makePage(`<empty-tortilla-file-upload></empty-tortilla-file-upload>`);
      const host = page.root as any;
      await host.addFiles([makeFile('a.txt', 'text/plain', 1)]);
      await page.waitForChanges();
      (page.rootInstance as any).removeFile(0);
      await page.waitForChanges();
      expect(announcer(page).textContent).toBe('a.txt removed');
      const b = makeFile('b.txt', 'text/plain', 1);
      await host.addFiles([b]);
      await page.waitForChanges();
      await host.setFileState(b, 'done');
      await page.waitForChanges();
      const first = announcer(page).textContent;
      expect(first).toBe('b.txt: Uploaded');
      // The same phrase again must still change the region's text, or it is not re-read.
      await host.setFileState(b, 'done');
      await page.waitForChanges();
      expect(announcer(page).textContent!.trim()).toBe('b.txt: Uploaded');
      expect(announcer(page).textContent).not.toBe(first);
    });

    it('results written before one render are all said, not only the last', async () => {
      const page = await makePage(
        `<empty-tortilla-file-upload multiple></empty-tortilla-file-upload>`,
      );
      const host = page.root as any;
      const a = makeFile('a.txt', 'text/plain', 1);
      const b = makeFile('b.txt', 'text/plain', 1);
      await host.addFiles([a, b]);
      await page.waitForChanges();
      // Two uploads finish in the same frame: two writes, one render.
      await Promise.all([
        host.setFileState(a, 'done'),
        host.setFileState(b, 'error', { message: 'Too slow' }),
      ]);
      await page.waitForChanges();
      expect(announcer(page).textContent).toBe('a.txt: Uploaded. b.txt: Failed. Too slow');
      // What is written after that render starts a new announcement.
      await host.setFileState(a, 'done');
      await page.waitForChanges();
      expect(announcer(page).textContent).toBe('a.txt: Uploaded');
      // A file added and finished at once: both are said.
      const c = makeFile('c.txt', 'text/plain', 1);
      await Promise.all([host.addFiles([c]), host.setFileState(c, 'done')]);
      await page.waitForChanges();
      expect(announcer(page).textContent).toBe('c.txt added. c.txt: Uploaded');
    });

    it('the parts of a file row are separate words, with no stylesheet', async () => {
      const page = await makePage(`<empty-tortilla-file-upload></empty-tortilla-file-upload>`);
      const host = page.root as any;
      const file = makeFile('report.txt', 'text/plain', 1200);
      await host.addFiles([file]);
      await host.setFileState(file, 'uploading', { progress: 0.25 });
      await page.waitForChanges();
      const row = () => {
        const name = page.root!.querySelector('[data-part="file-name"]')!;
        return name.parentElement!.textContent!;
      };
      expect(row()).toMatch(/^report\.txt 1\.2 kB Uploading 25%/);
      await host.setFileState(file, 'error', { message: 'Too slow' });
      await page.waitForChanges();
      expect(row()).toMatch(/^report\.txt 1\.2 kB Failed Too slow/);
    });

    it('counts go through Intl (ar-EG)', async () => {
      const page = await makePage(
        `<empty-tortilla-file-upload multiple locale="ar-EG" show-status></empty-tortilla-file-upload>`,
      );
      const host = page.root as any;
      await host.addFiles([makeFile('a.txt', 'text/plain', 1), makeFile('b.txt', 'text/plain', 1)]);
      await page.waitForChanges();
      const two = (2).toLocaleString('ar-EG');
      expect(announcer(page).textContent).toContain(`${two} files added`);
      expect(page.root!.querySelector('[data-part="status"]')!.textContent).toBe(
        `${two} files chosen`,
      );
    });

    it('showStatus renders a status line that describes the dropzone', async () => {
      const page = await makePage(
        `<empty-tortilla-file-upload show-status label="Files" multiple></empty-tortilla-file-upload>`,
      );
      const status = page.root!.querySelector('[data-part="status"]')!;
      expect(status.textContent).toBe('No file chosen');
      const zone = page.root!.querySelector('[data-part="dropzone"]')!;
      expect(zone.getAttribute('aria-describedby')!.split(' ')).toContain(status.id);
      const host = page.root as any;
      await host.addFiles([makeFile('a.txt', 'text/plain', 1)]);
      await page.waitForChanges();
      expect(status.textContent).toBe('a.txt');
      await host.addFiles([makeFile('b.txt', 'text/plain', 1)]);
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="status"]')!.textContent).toBe('2 files chosen');
    });

    it('no status line without showStatus', async () => {
      const page = await makePage(`<empty-tortilla-file-upload></empty-tortilla-file-upload>`);
      expect(page.root!.querySelector('[data-part="status"]')).toBeNull();
    });

    it('setFileState marks the row and shows the state as text, progress and message', async () => {
      const page = await makePage(
        `<empty-tortilla-file-upload multiple></empty-tortilla-file-upload>`,
      );
      const host = page.root as any;
      const a = makeFile('a.txt', 'text/plain', 1);
      const b = makeFile('b.txt', 'text/plain', 1);
      await host.addFiles([a, b]);
      await page.waitForChanges();
      await host.setFileState(a, 'uploading', { progress: 0.5 });
      await page.waitForChanges();
      const rows = page.root!.querySelectorAll('[data-part="file-item"]');
      expect(rows[0].getAttribute('data-state')).toBe('uploading');
      expect(rows[0].querySelector('[data-part="file-status"]')!.textContent).toBe('Uploading');
      expect(rows[0].querySelector('[data-part="file-progress"]')!.textContent).toBe(
        (0.5).toLocaleString('en', { style: 'percent' }),
      );
      expect(rows[1].hasAttribute('data-state')).toBe(false);

      await host.setFileState(1, 'error', { message: 'Server refused the file' });
      await page.waitForChanges();
      const row1 = page.root!.querySelectorAll('[data-part="file-item"]')[1];
      expect(row1.getAttribute('data-state')).toBe('error');
      expect(row1.querySelector('[data-part="file-status"]')!.textContent).toBe('Failed');
      expect(row1.querySelector('[data-part="file-message"]')!.textContent).toBe(
        'Server refused the file',
      );
      expect(announcer(page).textContent).toBe('b.txt: Failed. Server refused the file');

      await host.setFileState(a, 'done');
      await page.waitForChanges();
      expect(announcer(page).textContent).toBe('a.txt: Uploaded');
      const row0 = page.root!.querySelectorAll('[data-part="file-item"]')[0];
      expect(row0.querySelector('[data-part="file-progress"]')).toBeNull();

      await host.setFileState(a, 'idle');
      await page.waitForChanges();
      expect(
        page.root!.querySelectorAll('[data-part="file-item"]')[0].hasAttribute('data-state'),
      ).toBe(false);
    });

    it('fileStateLabels override the state words; unknown files are ignored', async () => {
      const page = await makePage(`<empty-tortilla-file-upload></empty-tortilla-file-upload>`);
      const host = page.root as any;
      host.fileStateLabels = { done: 'Téléversé' };
      const a = makeFile('a.txt', 'text/plain', 1);
      await host.addFiles([a]);
      await host.setFileState(makeFile('x.txt', 'text/plain', 1), 'done');
      await host.setFileState(a, 'done');
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="file-status"]')!.textContent).toBe('Téléversé');
    });
  });
});

describe('empty-tortilla-file-upload — B10 audit fixes', () => {
  const zone = (page: any) =>
    page.root!.querySelector('[data-part="dropzone"]')! as HTMLButtonElement;
  const drag = (type: string) => {
    const e = new Event(type, { bubbles: true, cancelable: true }) as Event & {
      dataTransfer: unknown;
    };
    e.dataTransfer = { dropEffect: 'copy', files: [makeFile('x.txt', 'text/plain', 1)] };
    return e;
  };

  it('readonly: no picker, a drag is refused (and its drop cancelled), no remove buttons', async () => {
    const page = await makePage(
      `<empty-tortilla-file-upload readonly multiple></empty-tortilla-file-upload>`,
    );
    const comp = page.rootInstance as any;
    comp.value = [makeFile('a.txt', 'text/plain', 1)];
    await page.waitForChanges();
    let picked = 0;
    comp.inputEl.click = () => picked++;
    zone(page).click();
    expect(picked).toBe(0);
    const over = drag('dragover');
    zone(page).dispatchEvent(over);
    await page.waitForChanges();
    expect(over.defaultPrevented).toBe(true);
    expect((over.dataTransfer as any).dropEffect).toBe('none');
    const outer = page.root!.querySelector('[data-empty-tortilla-component-name="file-upload"]')!;
    expect(outer.getAttribute('data-state')).toBe('readonly');
    const drop = drag('drop');
    zone(page).dispatchEvent(drop);
    await page.waitForChanges();
    expect(drop.defaultPrevented).toBe(true);
    expect(comp.files).toHaveLength(1);
    expect(outer.getAttribute('data-state')).toBe('readonly');
    expect(page.root!.querySelector('[data-part="close-button"]')).toBeNull();
    expect(zone(page).getAttribute('aria-disabled')).toBe('true');
  });

  it('disabled: the remove buttons are disabled too, and a remove does nothing', async () => {
    const page = await makePage(
      `<empty-tortilla-file-upload multiple></empty-tortilla-file-upload>`,
    );
    const comp = page.rootInstance as any;
    comp.value = [makeFile('a.txt', 'text/plain', 1), makeFile('b.txt', 'text/plain', 1)];
    (page.root as any).disabled = true;
    await page.waitForChanges();
    const btns = Array.from(
      page.root!.querySelectorAll<HTMLButtonElement>('[data-part="close-button"]'),
    );
    expect(btns).toHaveLength(2);
    expect(btns.every((b) => b.hasAttribute('disabled'))).toBe(true);
    comp.removeFile(0);
    expect(comp.files).toHaveLength(2);
  });

  it('single mode: a refused file leaves the chosen one in place, with no change event', async () => {
    const page = await makePage(
      `<empty-tortilla-file-upload accept="image/*"></empty-tortilla-file-upload>`,
    );
    const comp = page.rootInstance as any;
    const changes: File[][] = [];
    const rejects: unknown[] = [];
    page.root!.addEventListener('emptyTortillaFileUploadChange', (e) =>
      changes.push((e as CustomEvent).detail),
    );
    page.root!.addEventListener('emptyTortillaFileUploadReject', (e) =>
      rejects.push((e as CustomEvent).detail),
    );
    const photo = makeFile('photo.png', 'image/png', 10);
    await (page.root as any).addFiles([photo]);
    await (page.root as any).addFiles([makeFile('notes.txt', 'text/plain', 10)]);
    await (page.root as any).addFiles([]);
    await page.waitForChanges();
    expect(comp.files).toEqual([photo]);
    expect(changes.map((c) => c.map((f) => f.name))).toEqual([['photo.png']]);
    expect(rejects).toHaveLength(1);
  });

  it('slotted dropzone text names the dropzone; ariaLabel and dropzoneLabel are props', async () => {
    const slotted = await makePage(
      `<empty-tortilla-file-upload>Déposez vos fichiers ici</empty-tortilla-file-upload>`,
    );
    expect(zone(slotted).hasAttribute('aria-label')).toBe(false);
    const empty = await makePage(
      `<empty-tortilla-file-upload dropzone-label="Téléverser"></empty-tortilla-file-upload>`,
    );
    expect(zone(empty).getAttribute('aria-label')).toBe('Téléverser');
    const named = await makePage(
      `<empty-tortilla-file-upload aria-label="Pièces jointes">Déposez</empty-tortilla-file-upload>`,
    );
    expect(zone(named).getAttribute('aria-label')).toBe('Pièces jointes');
  });

  it('rows are keyed per file, not by name and index', async () => {
    const page = await makePage(
      `<empty-tortilla-file-upload multiple></empty-tortilla-file-upload>`,
    );
    const comp = page.rootInstance as any;
    const a = makeFile('a.txt', 'text/plain', 1);
    const b = makeFile('b.txt', 'text/plain', 1);
    const c = makeFile('c.txt', 'text/plain', 1);
    comp.value = [a, b, c];
    await page.waitForChanges();
    const third = page.root!.querySelectorAll('[data-part="file-item"]')[2];
    comp.removeFile(1);
    await page.waitForChanges();
    // c.txt's row is the same element: only b.txt's row went.
    expect(page.root!.querySelectorAll('[data-part="file-item"]')[1]).toBe(third);
  });
});

describe('empty-tortilla-file-upload — value model and form', () => {
  const zone = (page: any) => page.root!.querySelector('[data-part="dropzone"]') as HTMLElement;

  it('fires nothing at load; defaultValue seeds the list', async () => {
    const changes: unknown[] = [];
    const page = await newSpecPage({ components: COMPONENTS, html: '<div></div>' });
    page.body.addEventListener('emptyTortillaFileUploadChange', (e) => changes.push(e));
    const el = page.doc.createElement('empty-tortilla-file-upload') as any;
    const f = makeFile('a.txt', 'text/plain', 1);
    el.defaultValue = [f];
    page.body.appendChild(el);
    await page.waitForChanges();
    expect(el.value).toEqual([f]);
    expect(changes).toHaveLength(0);
  });

  it('a user add writes value; a prevented Change puts the previous list back', async () => {
    const page = await makePage(
      '<empty-tortilla-file-upload multiple></empty-tortilla-file-upload>',
    );
    const host = page.root as any;
    const a = makeFile('a.txt', 'text/plain', 1);
    await host.addFiles([a]);
    expect(host.value).toEqual([a]);
    host.addEventListener('emptyTortillaFileUploadChange', (e: Event) => e.preventDefault());
    await host.addFiles([makeFile('b.txt', 'text/plain', 1)]);
    await page.waitForChanges();
    expect(host.value).toEqual([a]);
    (page.rootInstance as any).removeFile(0);
    await page.waitForChanges();
    expect(host.value).toEqual([a]);
  });

  it('a form reset returns to defaultValue (else the loaded list), emitting only on a change', async () => {
    const page = await makePage(
      '<empty-tortilla-file-upload multiple></empty-tortilla-file-upload>',
    );
    const host = page.root as any;
    const changes: File[][] = [];
    host.addEventListener('emptyTortillaFileUploadChange', (e: CustomEvent) =>
      changes.push(e.detail),
    );
    (page.rootInstance as any).formResetCallback();
    expect(changes).toHaveLength(0);
    await host.addFiles([makeFile('a.txt', 'text/plain', 1)]);
    changes.length = 0;
    (page.rootInstance as any).formResetCallback();
    await page.waitForChanges();
    expect(host.value).toEqual([]);
    expect(changes).toEqual([[]]);
    expect(page.root!.querySelector('[data-part="file-list"]')).toBeNull();
  });

  it('an empty item in accept is ignored, not "any file without a type"', async () => {
    const page = await makePage(
      '<empty-tortilla-file-upload multiple accept="image/*, ,"></empty-tortilla-file-upload>',
    );
    const host = page.root as any;
    await host.addFiles([makeFile('payload.bin', '', 1), makeFile('a.png', 'image/png', 1)]);
    expect(host.value.map((f: File) => f.name)).toEqual(['a.png']);
  });

  it('fileStateLabels and sizeFormat take a JSON attribute', async () => {
    const page = await makePage(
      `<empty-tortilla-file-upload file-state-labels='{"done":"Envoyé"}' size-format='{"maximumFractionDigits":0}'></empty-tortilla-file-upload>`,
    );
    const host = page.root as any;
    const f = makeFile('a.txt', 'text/plain', 1536);
    await host.addFiles([f]);
    await host.setFileState(f, 'done');
    await page.waitForChanges();
    expect(page.root!.querySelector('[data-part="file-status"]')!.textContent).toBe('Envoyé');
    expect(page.root!.querySelector('[data-part="file-size"]')!.textContent).toBe('2 kB');
  });

  it('required is said in the dropzone description; aria-label moves off the host', async () => {
    const page = await makePage(
      '<empty-tortilla-file-upload required aria-label="Résumé" required-label="Obligatoire"></empty-tortilla-file-upload>',
    );
    expect(page.root!.hasAttribute('aria-label')).toBe(false);
    expect(zone(page).getAttribute('aria-label')).toBe('Résumé');
    expect(zone(page).hasAttribute('aria-required')).toBe(false);
    const ids = zone(page).getAttribute('aria-describedby')!.split(' ');
    const req = ids.find((id) => id.endsWith('-required'))!;
    expect(page.root!.querySelector(`#${req}`)!.textContent).toBe('Obligatoire');
  });

  it('the inner file input has no name and no form owner', async () => {
    const page = await makePage(
      '<empty-tortilla-file-upload name="files"></empty-tortilla-file-upload>',
    );
    const input = page.root!.querySelector('input[type="file"]')!;
    expect(input.hasAttribute('name')).toBe(false);
    expect(input.getAttribute('form')).toBe('');
  });
});

describe('empty-tortilla-file-upload — drop target', () => {
  /** A drag event as the engine sends it: what it carries, and where the pointer went. */
  const fire = (
    el: Element,
    type: string,
    opts: { files?: File[]; types?: string[]; related?: Element | null } = {},
  ) => {
    const e = new Event(type, { bubbles: true, cancelable: true }) as Event & {
      dataTransfer: { dropEffect: string; types: string[]; files: File[] };
    };
    e.dataTransfer = {
      dropEffect: 'copy',
      types: opts.types ?? ['Files'],
      files: opts.files ?? [],
    };
    Object.defineProperty(e, 'relatedTarget', { value: opts.related ?? null });
    el.dispatchEvent(e);
    return e;
  };

  const COMPOSER = `
    <div id="composer">
      <textarea id="box"></textarea>
      <span id="chip">chip</span>
      <empty-tortilla-file-upload drop-target="composer" show-dropzone="false" multiple></empty-tortilla-file-upload>
    </div>
    <div id="other"></div>`;

  const parts = (page: any) => {
    const host = page.body.querySelector('empty-tortilla-file-upload') as any;
    return {
      host,
      composer: page.body.querySelector('#composer')!,
      box: page.body.querySelector('#box')!,
      chip: page.body.querySelector('#chip')!,
      other: page.body.querySelector('#other')!,
      outer: () => host.querySelector('[data-empty-tortilla-component-name="file-upload"]')!,
      said: () => host.querySelector('[data-part="announcer"]')!.textContent,
    };
  };

  it('marks the target while files are over it, across its children, and announces once', async () => {
    const page = await makePage(COMPOSER);
    const p = parts(page);
    fire(p.box, 'dragenter');
    const over = fire(p.box, 'dragover');
    await page.waitForChanges();
    expect(over.defaultPrevented).toBe(true);
    expect(p.composer.getAttribute('data-drag-over')).toBe('true');
    expect(p.outer().getAttribute('data-state')).toBe('drag-over');
    expect(p.said()).toBe('Entered drop zone');

    // Into a child: the next element's enter comes before the last one's leave.
    fire(p.chip, 'dragenter', { related: p.box });
    fire(p.box, 'dragleave', { related: p.chip });
    await page.waitForChanges();
    expect(p.composer.getAttribute('data-drag-over')).toBe('true');
    expect(p.said()).toBe('Entered drop zone');

    // Out of the target (an engine that names no related target: the count decides).
    fire(p.chip, 'dragleave');
    await page.waitForChanges();
    expect(p.composer.hasAttribute('data-drag-over')).toBe(false);
    expect(p.outer().getAttribute('data-state')).toBe('default');
    expect(p.said()).toBe('Left drop zone');
  });

  it('a related target outside the target ends the drag even if the count is off', async () => {
    const page = await makePage(COMPOSER);
    const p = parts(page);
    fire(p.box, 'dragenter');
    fire(p.chip, 'dragenter');
    await page.waitForChanges();
    fire(p.chip, 'dragleave', { related: p.other });
    await page.waitForChanges();
    expect(p.composer.hasAttribute('data-drag-over')).toBe(false);
  });

  it('a drop adds the files, is cancelled and ends the drag without a "left"', async () => {
    const page = await makePage(COMPOSER);
    const p = parts(page);
    const changes: File[][] = [];
    p.host.addEventListener('emptyTortillaFileUploadChange', (e: CustomEvent<File[]>) =>
      changes.push(e.detail),
    );
    fire(p.box, 'dragenter');
    fire(p.box, 'dragover');
    await page.waitForChanges();
    const drop = fire(p.box, 'drop', { files: [makeFile('notes.txt', 'text/plain', 1)] });
    await page.waitForChanges();
    expect(drop.defaultPrevented).toBe(true);
    expect(p.host.value.map((f: File) => f.name)).toEqual(['notes.txt']);
    expect(changes).toHaveLength(1);
    expect(p.composer.hasAttribute('data-drag-over')).toBe(false);
    expect(p.said()).toBe('notes.txt added');
  });

  it('leaves a drag without files (selected text) to the browser', async () => {
    const page = await makePage(COMPOSER);
    const p = parts(page);
    fire(p.box, 'dragenter', { types: ['text/plain'] });
    const over = fire(p.box, 'dragover', { types: ['text/plain'] });
    const drop = fire(p.box, 'drop', { types: ['text/plain'] });
    await page.waitForChanges();
    expect(over.defaultPrevented).toBe(false);
    expect(drop.defaultPrevented).toBe(false);
    expect(p.composer.hasAttribute('data-drag-over')).toBe(false);
  });

  it('read-only refuses a drag on the target and cancels its drop', async () => {
    const page = await makePage(COMPOSER);
    const p = parts(page);
    p.host.readonly = true;
    await page.waitForChanges();
    fire(p.box, 'dragenter');
    const over = fire(p.box, 'dragover');
    await page.waitForChanges();
    expect(over.defaultPrevented).toBe(true);
    expect(over.dataTransfer.dropEffect).toBe('none');
    expect(p.composer.hasAttribute('data-drag-over')).toBe(false);
    const drop = fire(p.box, 'drop', { files: [makeFile('a.txt', 'text/plain', 1)] });
    await page.waitForChanges();
    expect(drop.defaultPrevented).toBe(true);
    expect(p.host.value).toEqual([]);
  });

  it('takes an element; a new target moves the listeners and clears the old mark; a disconnect unbinds', async () => {
    const page = await makePage(COMPOSER);
    const p = parts(page);
    fire(p.box, 'dragenter');
    await page.waitForChanges();
    expect(p.composer.getAttribute('data-drag-over')).toBe('true');

    p.host.dropTarget = p.other;
    await page.waitForChanges();
    expect(p.composer.hasAttribute('data-drag-over')).toBe(false);
    fire(p.box, 'dragenter');
    await page.waitForChanges();
    expect(p.composer.hasAttribute('data-drag-over')).toBe(false);
    fire(p.other, 'dragenter');
    await page.waitForChanges();
    expect(p.other.getAttribute('data-drag-over')).toBe('true');

    p.host.remove();
    await page.waitForChanges();
    expect(p.other.hasAttribute('data-drag-over')).toBe(false);
    const drop = fire(p.other, 'drop', { files: [makeFile('a.txt', 'text/plain', 1)] });
    expect(drop.defaultPrevented).toBe(false);
  });
});
