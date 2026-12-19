import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';

const BASE_STYLES = `
  <style>
    empty-tortilla-file-upload { display: block; width: 400px; font-family: system-ui; font-size: 14px; }
    empty-tortilla-label [data-empty-tortilla-component-name="label"] { display: block; margin-bottom: 4px; font-weight: 500; color: #374151; }
    [data-part="dropzone"] { display: flex; align-items: center; justify-content: center; width: 100%; font: inherit; background: none; border: 2px dashed #d1d5db; border-radius: 8px; padding: 32px 16px; cursor: pointer; outline: none; color: #6b7280; }
    [data-part="dropzone"]:focus-visible { box-shadow: 0 0 0 2px #6366f1; }
    [data-part="dropzone"][data-state="drag-over"] { border-color: #6366f1; background: #f5f3ff; }
    [data-part="dropzone"][data-state="disabled"] { opacity: 0.5; cursor: not-allowed; }
    [data-part="dropzone"][data-state="invalid"] { border-color: #ef4444; }
    [data-part="helper"] { display: block; margin-top: 4px; font-size: 12px; color: #6b7280; }
    [data-part="error"] { display: block; margin-top: 4px; font-size: 12px; color: #b91c1c; }
    [data-part="file-list"] { list-style: none; margin: 8px 0 0; padding: 0; }
    [data-part="file-item"] { display: flex; align-items: center; gap: 8px; padding: 6px 8px; border-radius: 6px; background: #f9fafb; margin-bottom: 4px; }
    [data-part="file-name"] { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    [data-part="file-size"] { font-size: 12px; color: #6b7280; }
    [data-part="close-button"] { border: none; background: none; cursor: pointer; padding: 2px; color: #9ca3af; }
  </style>
`;

const BASIC = `
  ${BASE_STYLES}
  <empty-tortilla-file-upload label="Upload files" helper-text="PNG, JPG up to 5MB">
    Drop files here or click to browse
  </empty-tortilla-file-upload>
`;

const MULTIPLE = `
  ${BASE_STYLES}
  <empty-tortilla-file-upload label="Documents" multiple max-files="3">
    Drop up to 3 files
  </empty-tortilla-file-upload>
`;

const DISABLED = `
  ${BASE_STYLES}
  <empty-tortilla-file-upload label="Upload" disabled>
    Drop files here
  </empty-tortilla-file-upload>
`;

const INVALID = `
  ${BASE_STYLES}
  <empty-tortilla-file-upload label="Upload" invalid error-text="File too large" helper-text="Max 5MB">
    Drop files here
  </empty-tortilla-file-upload>
`;

const WITH_ACCEPT = `
  ${BASE_STYLES}
  <empty-tortilla-file-upload label="Images only" accept="image/*">
    Drop images here
  </empty-tortilla-file-upload>
`;

const WITH_MAX_SIZE = `
  ${BASE_STYLES}
  <empty-tortilla-file-upload label="Upload" max-size="1024">
    Max 1KB
  </empty-tortilla-file-upload>
`;

test.describe('empty-tortilla-file-upload', () => {
  // ── Rendering ──────────────────────────────────────────────────────────

  test('renders dropzone as a real <button type="button">', async ({ page }) => {
    await setContent(page, BASIC);
    const dz = page.locator('[data-part="dropzone"]');
    await expect(dz).toHaveJSProperty('tagName', 'BUTTON');
    await expect(dz).toHaveAttribute('type', 'button');
  });

  test('renders label text', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(page.locator('label')).toHaveText('Upload files');
  });

  test('renders helper text', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(page.locator('[data-part="helper"]')).toHaveText('PNG, JPG up to 5MB');
  });

  test('does not render file-list initially', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(page.locator('[data-part="file-list"]')).not.toBeAttached();
  });

  test('renders error with role="alert" when invalid', async ({ page }) => {
    await setContent(page, INVALID);
    await expect(page.locator('[data-part="error"]')).toHaveAttribute('role', 'alert');
    await expect(page.locator('[data-part="error"]')).toHaveText('File too large');
  });

  test('does not render error when not invalid', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(page.locator('[data-part="error"]')).not.toBeAttached();
  });

  // ── State attributes ────────────────────────────────────────────────────

  test('root has data-state="default" initially', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(
      page.locator(
        'empty-tortilla-file-upload > [data-empty-tortilla-component-name="file-upload"]',
      ),
    ).toHaveAttribute('data-state', 'default');
  });

  test('root has data-state="disabled" when disabled', async ({ page }) => {
    await setContent(page, DISABLED);
    await expect(
      page.locator(
        'empty-tortilla-file-upload > [data-empty-tortilla-component-name="file-upload"]',
      ),
    ).toHaveAttribute('data-state', 'disabled');
  });

  test('root has data-state="invalid" when invalid', async ({ page }) => {
    await setContent(page, INVALID);
    await expect(
      page.locator(
        'empty-tortilla-file-upload > [data-empty-tortilla-component-name="file-upload"]',
      ),
    ).toHaveAttribute('data-state', 'invalid');
  });

  test('dropzone is natively disabled when disabled', async ({ page }) => {
    await setContent(page, DISABLED);
    await expect(page.locator('[data-part="dropzone"]')).toBeDisabled();
  });

  test('dropzone is not focusable when disabled', async ({ page }) => {
    await setContent(page, DISABLED);
    await page.locator('[data-part="dropzone"]').focus();
    await expect(page.locator('[data-part="dropzone"]')).not.toBeFocused();
  });

  // ── File selection via input ────────────────────────────────────────────

  test('selecting a file via input shows it in the file list', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('input[type="file"]').setInputFiles({
      name: 'photo.png',
      mimeType: 'image/png',
      buffer: Buffer.alloc(1024),
    });
    await expect(page.locator('[data-part="file-name"]')).toHaveText('photo.png');
    await expect(page.locator('[data-part="file-size"]')).toHaveText('1 kB');
  });

  test('selecting a file emits emptyTortillaFileUploadChange', async ({ page }) => {
    await setContent(page, BASIC);
    const getEvents = await spyOnEvent(page, 'emptyTortillaFileUploadChange');
    await page.locator('input[type="file"]').setInputFiles({
      name: 'doc.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.alloc(512),
    });
    const events = await getEvents();
    // File objects are non-serializable across the JS bridge, so just verify
    // the event fires; file content is tested via the UI assertions.
    expect(events).toHaveLength(1);
  });

  test('single mode: selecting second file replaces first', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('input[type="file"]').setInputFiles({
      name: 'first.png',
      mimeType: 'image/png',
      buffer: Buffer.alloc(100),
    });
    await expect(page.locator('[data-part="file-item"]')).toHaveCount(1);
    await page.locator('input[type="file"]').setInputFiles({
      name: 'second.png',
      mimeType: 'image/png',
      buffer: Buffer.alloc(100),
    });
    await expect(page.locator('[data-part="file-item"]')).toHaveCount(1);
    await expect(page.locator('[data-part="file-name"]')).toHaveText('second.png');
  });

  test('multiple mode: files accumulate', async ({ page }) => {
    await setContent(page, MULTIPLE);
    await page.locator('input[type="file"]').setInputFiles({
      name: 'a.txt',
      mimeType: 'text/plain',
      buffer: Buffer.alloc(10),
    });
    await page.locator('input[type="file"]').setInputFiles({
      name: 'b.txt',
      mimeType: 'text/plain',
      buffer: Buffer.alloc(10),
    });
    await expect(page.locator('[data-part="file-item"]')).toHaveCount(2);
  });

  // ── accept constraint ───────────────────────────────────────────────────

  test('rejects file not matching accept type and emits emptyTortillaFileUploadReject', async ({
    page,
  }) => {
    await setContent(page, WITH_ACCEPT);
    const getEvents = await spyOnEvent(page, 'emptyTortillaFileUploadReject');
    await page.locator('input[type="file"]').setInputFiles({
      name: 'doc.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.alloc(100),
    });
    const events = await getEvents();
    expect(events).toHaveLength(1);
    expect((events[0] as any)[0].reason).toBe('type');
    await expect(page.locator('[data-part="file-list"]')).not.toBeAttached();
  });

  test('accepts file matching accept type', async ({ page }) => {
    await setContent(page, WITH_ACCEPT);
    await page.locator('input[type="file"]').setInputFiles({
      name: 'photo.jpg',
      mimeType: 'image/jpeg',
      buffer: Buffer.alloc(100),
    });
    await expect(page.locator('[data-part="file-name"]')).toHaveText('photo.jpg');
  });

  // ── maxSize constraint ──────────────────────────────────────────────────

  test('rejects file exceeding maxSize and emits emptyTortillaFileUploadReject', async ({
    page,
  }) => {
    await setContent(page, WITH_MAX_SIZE);
    const getEvents = await spyOnEvent(page, 'emptyTortillaFileUploadReject');
    await page.locator('input[type="file"]').setInputFiles({
      name: 'large.txt',
      mimeType: 'text/plain',
      buffer: Buffer.alloc(2048),
    });
    const events = await getEvents();
    expect(events).toHaveLength(1);
    expect((events[0] as any)[0].reason).toBe('size');
    await expect(page.locator('[data-part="file-list"]')).not.toBeAttached();
  });

  // ── File removal ────────────────────────────────────────────────────────

  test('clicking remove button removes the file', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('input[type="file"]').setInputFiles({
      name: 'img.png',
      mimeType: 'image/png',
      buffer: Buffer.alloc(100),
    });
    await expect(page.locator('[data-part="file-item"]')).toHaveCount(1);
    await page.locator('[data-part="close-button"]').click();
    await expect(page.locator('[data-part="file-list"]')).not.toBeAttached();
  });

  test('removing a file emits emptyTortillaFileUploadChange with updated list', async ({
    page,
  }) => {
    await setContent(page, MULTIPLE);
    await page.locator('input[type="file"]').setInputFiles({
      name: 'a.txt',
      mimeType: 'text/plain',
      buffer: Buffer.alloc(10),
    });
    await page.locator('input[type="file"]').setInputFiles({
      name: 'b.txt',
      mimeType: 'text/plain',
      buffer: Buffer.alloc(10),
    });
    await expect(page.locator('[data-part="file-item"]')).toHaveCount(2);
    const getEvents = await spyOnEvent(page, 'emptyTortillaFileUploadChange');
    await page.locator('[data-part="close-button"]').first().click();
    const events = await getEvents();
    expect(events).toHaveLength(1);
    expect(events[0] as any).toHaveLength(1);
  });

  // ── Disabled — no-op ────────────────────────────────────────────────────

  test('disabled component does not emit change on input', async ({ page }) => {
    await setContent(page, DISABLED);
    const getEvents = await spyOnEvent(page, 'emptyTortillaFileUploadChange');
    // Direct setInputFiles still fires the change event on the input, but our
    // handler has a disabled guard. The input is also natively disabled, so
    // setInputFiles is expected to be a no-op. We verify no change emitted.
    await page
      .locator('input[type="file"]')
      .setInputFiles(
        { name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.alloc(10) },
        { noWaitAfter: true },
      );
    const events = await getEvents();
    expect(events).toHaveLength(0);
  });

  // ── Keyboard ────────────────────────────────────────────────────────────

  test('dropzone is focusable via Tab', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-part="dropzone"]').focus();
    await expect(page.locator('[data-part="dropzone"]')).toBeFocused();
  });

  // A real <label for> click-forwards to its associated control natively — a bare
  // <span> (the pre-retrofit markup) never did. This locks that in.
  test('clicking the label text opens the file picker', async ({ page }) => {
    await setContent(page, BASIC);
    const [chooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      page.locator('label').click(),
    ]);
    expect(chooser).toBeTruthy();
  });

  test('Enter on the focused dropzone opens the file picker', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-part="dropzone"]').focus();
    // Listening turns the browser's file chooser interception on without waiting for it. A click
    // gives it time (it checks the target first); a key press does not, and one that arrives
    // first opens a chooser nobody reports. One round trip to the page settles the order.
    const pending = page.waitForEvent('filechooser');
    await page.evaluate(() => 0);
    await page.keyboard.press('Enter');
    expect(await pending).toBeTruthy();
  });

  // ── Drag and drop ───────────────────────────────────────────────────────

  test('dragging over dropzone sets data-state="drag-over"', async ({ page }) => {
    await setContent(page, BASIC);
    await page.evaluate(() => {
      const dz = document.querySelector('[data-part="dropzone"]')!;
      const dt = new DataTransfer();
      dz.dispatchEvent(new DragEvent('dragover', { bubbles: true, dataTransfer: dt }));
    });
    await expect(page.locator('[data-part="dropzone"]')).toHaveAttribute('data-state', 'drag-over');
  });

  test('drop adds file to the list', async ({ page }) => {
    await setContent(page, BASIC);
    const getEvents = await spyOnEvent(page, 'emptyTortillaFileUploadChange');
    await page.evaluate(() => {
      const dz = document.querySelector('[data-part="dropzone"]')!;
      const dt = new DataTransfer();
      dt.items.add(new File([new Uint8Array(100)], 'dropped.png', { type: 'image/png' }));
      dz.dispatchEvent(new DragEvent('drop', { bubbles: true, dataTransfer: dt }));
    });
    const events = await getEvents();
    expect(events).toHaveLength(1);
    await expect(page.locator('[data-part="file-name"]')).toHaveText('dropped.png');
  });

  // ── Accessibility ───────────────────────────────────────────────────────

  test('axe audit passes — default', async ({ page }) => {
    await setContent(page, BASIC);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — disabled', async ({ page }) => {
    await setContent(page, DISABLED);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — invalid', async ({ page }) => {
    await setContent(page, INVALID);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — with files', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('input[type="file"]').setInputFiles({
      name: 'photo.png',
      mimeType: 'image/png',
      buffer: Buffer.alloc(512),
    });
    await expect(page.locator('[data-part="file-item"]')).toHaveCount(1);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  // ── Visual snapshots ────────────────────────────────────────────────────

  test('visual: file-upload-default', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(page).toHaveScreenshot('file-upload-default.png');
  });

  test('visual: file-upload-with-file', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('input[type="file"]').setInputFiles({
      name: 'photo.png',
      mimeType: 'image/png',
      buffer: Buffer.alloc(1024),
    });
    await expect(page.locator('[data-part="file-item"]')).toHaveCount(1);
    await expect(page).toHaveScreenshot('file-upload-with-file.png');
  });

  test('visual: file-upload-disabled', async ({ page }) => {
    await setContent(page, DISABLED);
    await expect(page).toHaveScreenshot('file-upload-disabled.png');
  });

  test('visual: file-upload-invalid', async ({ page }) => {
    await setContent(page, INVALID);
    await expect(page).toHaveScreenshot('file-upload-invalid.png');
  });
});

test.describe('empty-tortilla-file-upload — B10', () => {
  const three = [
    { name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('a') },
    { name: 'b.txt', mimeType: 'text/plain', buffer: Buffer.from('b') },
    { name: 'c.txt', mimeType: 'text/plain', buffer: Buffer.from('c') },
  ];

  test('removing a file moves focus to the next remove button, then the dropzone', async ({
    page,
  }) => {
    await setContent(page, MULTIPLE);
    await page.locator('input[type="file"]').setInputFiles(three);
    await expect(page.locator('[data-part="file-item"]')).toHaveCount(3);
    await page.getByRole('button', { name: 'Remove b.txt' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="file-item"]')).toHaveCount(2);
    await expect(page.getByRole('button', { name: 'Remove c.txt' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'Remove a.txt' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="file-item"]')).toHaveCount(0);
    await expect(page.locator('[data-part="dropzone"]')).toBeFocused();
  });

  test('default-slot text a framework fills in (or empties) later names the dropzone', async ({
    page,
  }) => {
    // A framework binding updates the text node in place, after the component has loaded.
    await setContent(page, '<empty-tortilla-file-upload> </empty-tortilla-file-upload>');
    const zone = page.locator('[data-part="dropzone"]');
    await expect(zone).toHaveAccessibleName('Upload files');
    const setText = (text: string) =>
      page.evaluate((t) => {
        const host = document.querySelector('empty-tortilla-file-upload')!;
        const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
        // The consumer's own text node, wherever the slot relocated it.
        let n: Node | null;
        while ((n = walker.nextNode()))
          if ((n as Text).data === ' ' || (n as Text).data === 'Drop files here') {
            (n as Text).data = t;
            return;
          }
        throw new Error('text node not found');
      }, text);
    await setText('Drop files here');
    await expect(zone).toHaveAccessibleName('Drop files here');
    await expect(zone).not.toHaveAttribute('aria-label');
    await setText(' ');
    await expect(zone).toHaveAccessibleName('Upload files');
  });

  test('readonly opens no picker, refuses a drop and shows no remove buttons', async ({ page }) => {
    await setContent(page, MULTIPLE.replace('multiple', 'multiple readonly'));
    await page.evaluate(async () => {
      const el = document.querySelector('empty-tortilla-file-upload') as any;
      el.readonly = false;
      await el.addFiles([new File(['a'], 'a.txt', { type: 'text/plain' })]);
      el.readonly = true;
    });
    await expect(page.locator('[data-part="file-item"]')).toHaveCount(1);
    await expect(page.locator('[data-part="close-button"]')).toHaveCount(0);
    let chooser = false;
    page.on('filechooser', () => (chooser = true));
    // aria-disabled: Playwright would wait for it to be enabled, as a user's click would not.
    await page.locator('[data-part="dropzone"]').click({ force: true });
    // negative check: a disabled dropzone opens no chooser
    await page.waitForTimeout(200);
    expect(chooser).toBe(false);
    const result = await page.locator('[data-part="dropzone"]').evaluate((zone) => {
      const dt = new DataTransfer();
      dt.items.add(new File(['x'], 'x.txt', { type: 'text/plain' }));
      const over = new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt });
      zone.dispatchEvent(over);
      const drop = new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt });
      zone.dispatchEvent(drop);
      return { dropCancelled: drop.defaultPrevented, effect: dt.dropEffect };
    });
    expect(result.dropCancelled).toBe(true);
    await expect(page.locator('[data-part="file-item"]')).toHaveCount(1);
    await expect(page.locator('[data-part="dropzone"]')).toHaveAttribute('data-state', 'readonly');
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('a drop target shows the drag across its children, and a drop on it adds the files', async ({
    page,
  }) => {
    await setContent(
      page,
      `${BASE_STYLES}
      <div id="composer">
        <textarea aria-label="Reply"></textarea>
        <empty-tortilla-file-upload drop-target="composer" show-dropzone="false" multiple></empty-tortilla-file-upload>
        <button type="button">Send</button>
      </div>`,
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaFileUploadChange');
    const composer = page.locator('#composer');
    const drag = (steps: [string, string, string | null][]) =>
      page.evaluate((list) => {
        const dt = new DataTransfer();
        dt.items.add(new File(['x'], 'notes.txt', { type: 'text/plain' }));
        return list.map(([type, target, related]) => {
          const e = new DragEvent(type, {
            bubbles: true,
            cancelable: true,
            dataTransfer: dt,
            relatedTarget: related ? document.querySelector(related) : null,
          });
          document.querySelector(target)!.dispatchEvent(e);
          return e.defaultPrevented;
        });
      }, steps);

    await drag([
      ['dragenter', '#composer textarea', null],
      ['dragover', '#composer textarea', null],
    ]);
    await expect(composer).toHaveAttribute('data-drag-over', 'true');
    await expect(
      page.locator('[data-empty-tortilla-component-name="file-upload"]'),
    ).toHaveAttribute('data-state', 'drag-over');
    // Across a child: the next enter comes before the last leave, and the state stays on.
    await drag([
      ['dragenter', '#composer button', '#composer textarea'],
      ['dragleave', '#composer textarea', '#composer button'],
    ]);
    await expect(composer).toHaveAttribute('data-drag-over', 'true');
    await expect(page.locator('[data-part="announcer"]')).toHaveText('Entered drop zone');
    await drag([['dragleave', '#composer button', 'body']]);
    await expect(composer).not.toHaveAttribute('data-drag-over');
    await expect(page.locator('[data-part="announcer"]')).toHaveText('Left drop zone');

    const [, , dropCancelled] = await drag([
      ['dragenter', '#composer textarea', null],
      ['dragover', '#composer textarea', null],
      ['drop', '#composer textarea', null],
    ]);
    expect(dropCancelled).toBe(true);
    await expect(page.locator('[data-part="file-name"]')).toHaveText('notes.txt');
    await expect(composer).not.toHaveAttribute('data-drag-over');
    expect(await getEvents()).toHaveLength(1);
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('a dropzone without a label is named by its own text', async ({ page }) => {
    await setContent(
      page,
      `${BASE_STYLES}<empty-tortilla-file-upload>Déposez vos fichiers ici</empty-tortilla-file-upload>`,
    );
    await expect(page.getByRole('button', { name: 'Déposez vos fichiers ici' })).toBeVisible();
  });
});
