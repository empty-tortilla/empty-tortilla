import { newSpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaProgress } from './progress';

describe('empty-tortilla-progress', () => {
  describe('rendering', () => {
    it('renders element with role="progressbar"', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaProgress],
        html: `<empty-tortilla-progress label="Loading" value="50"></empty-tortilla-progress>`,
      });
      expect(page.root!.querySelector('[role="progressbar"]')).not.toBeNull();
    });

    it('aria-valuenow equals value prop', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaProgress],
        html: `<empty-tortilla-progress label="Loading" value="75"></empty-tortilla-progress>`,
      });
      const track = page.root!.querySelector('[role="progressbar"]')!;
      expect(track.getAttribute('aria-valuenow')).toBe('75');
    });

    it('aria-valuemin and aria-valuemax present', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaProgress],
        html: `<empty-tortilla-progress label="Loading" value="50" min="0" max="100"></empty-tortilla-progress>`,
      });
      const track = page.root!.querySelector('[role="progressbar"]')!;
      expect(track.getAttribute('aria-valuemin')).toBe('0');
      expect(track.getAttribute('aria-valuemax')).toBe('100');
    });

    it('aria-valuenow absent when value not set (indeterminate)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaProgress],
        html: `<empty-tortilla-progress label="Loading"></empty-tortilla-progress>`,
      });
      const track = page.root!.querySelector('[role="progressbar"]')!;
      expect(track.hasAttribute('aria-valuenow')).toBe(false);
    });

    it('data-state="determinate" when value set', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaProgress],
        html: `<empty-tortilla-progress label="Loading" value="50"></empty-tortilla-progress>`,
      });
      expect(page.root!.querySelector('[data-part="track"]')!.getAttribute('data-state')).toBe(
        'determinate',
      );
    });

    it('data-state="indeterminate" when value not set', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaProgress],
        html: `<empty-tortilla-progress label="Loading"></empty-tortilla-progress>`,
      });
      expect(page.root!.querySelector('[data-part="track"]')!.getAttribute('data-state')).toBe(
        'indeterminate',
      );
    });

    it('bar width style reflects percentage', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaProgress],
        html: `<empty-tortilla-progress label="Loading" value="50"></empty-tortilla-progress>`,
      });
      const bar = page.root!.querySelector('[data-part="bar"]') as HTMLElement;
      expect(bar.style.width).toBe('50%');
    });

    it('bar has no width style when indeterminate', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaProgress],
        html: `<empty-tortilla-progress label="Loading"></empty-tortilla-progress>`,
      });
      const bar = page.root!.querySelector('[data-part="bar"]') as HTMLElement;
      expect(bar.style.width).toBeFalsy();
    });

    it('label renders when label prop set', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaProgress],
        html: `<empty-tortilla-progress label="Uploading file"></empty-tortilla-progress>`,
      });
      const label = page.root!.querySelector('[data-part="label"]');
      expect(label).not.toBeNull();
      expect(label!.textContent).toContain('Uploading file');
    });

    it('label element not rendered when label not set', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaProgress],
        html: `<empty-tortilla-progress aria-label="Loading"></empty-tortilla-progress>`,
      });
      expect(page.root!.querySelector('[data-part="label"]')).toBeNull();
    });
  });

  describe('accessibility', () => {
    it('passes axe — determinate with label', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaProgress],
        html: `<empty-tortilla-progress label="Uploading" value="60"></empty-tortilla-progress>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe — indeterminate with label', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaProgress],
        html: `<empty-tortilla-progress label="Loading"></empty-tortilla-progress>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe — with ariaLabel only (no label prop)', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaProgress],
        html: `<empty-tortilla-progress aria-label="File upload progress" value="30"></empty-tortilla-progress>`,
      });
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });

  const norm = (t: string | null | undefined) => (t ?? '').replace(/\s/g, ' ');
  describe('number formatting', () => {
    it('reads a valueText template with numbers formatted for the locale', async () => {
      const page = await newSpecPage({
        components: [EmptyTortillaProgress],
        html: `<empty-tortilla-progress label="Upload" value="45" locale="ar-EG" value-text="{percent}% done, {value} of {max}"></empty-tortilla-progress>`,
      });
      expect(
        norm(page.root!.querySelector('[role="progressbar"]')!.getAttribute('aria-valuetext')),
      ).toBe('٤٥% done, ٤٥ of ١٠٠');
      const plain = await newSpecPage({
        components: [EmptyTortillaProgress],
        html: `<empty-tortilla-progress label="Upload" value="45"></empty-tortilla-progress>`,
      });
      expect(
        plain.root!.querySelector('[role="progressbar"]')!.hasAttribute('aria-valuetext'),
      ).toBe(false);
    });
  });

  it('writes the rounded percent as data-percent and a custom property on a determinate track', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaProgress],
      html: `<empty-tortilla-progress value="1" min="0" max="3"></empty-tortilla-progress>`,
    });
    const track = page.root!.querySelector<HTMLElement>('[data-part="track"]')!;
    expect(track.getAttribute('data-percent')).toBe('33');
    expect(track.style.getPropertyValue('--empty-tortilla-progress-percent')).toBe('33');
    const idle = await newSpecPage({
      components: [EmptyTortillaProgress],
      html: `<empty-tortilla-progress></empty-tortilla-progress>`,
    });
    expect(idle.root!.querySelector('[data-part="track"]')!.hasAttribute('data-percent')).toBe(
      false,
    );
  });

  it('clamps aria-valuenow into the range and reads the raw value in aria-valuetext', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaProgress],
      html: `<empty-tortilla-progress value="130" max="100" locale="en"></empty-tortilla-progress>`,
    });
    const bar = page.root!.querySelector('[role="progressbar"]')!;
    expect(bar.getAttribute('aria-valuenow')).toBe('100');
    expect(bar.getAttribute('aria-valuetext')).toBe('130');
    const low = await newSpecPage({
      components: [EmptyTortillaProgress],
      html: `<empty-tortilla-progress value="-5"></empty-tortilla-progress>`,
    });
    expect(low.root!.querySelector('[role="progressbar"]')!.getAttribute('aria-valuenow')).toBe(
      '0',
    );
  });

  it('takes numberFormat as a JSON attribute and the locale from the page', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaProgress],
      html: `<div lang="de"><empty-tortilla-progress value="0.5" max="1" value-text="{value}" number-format='{"minimumFractionDigits":2}'></empty-tortilla-progress></div>`,
    });
    expect(page.body.querySelector('[role="progressbar"]')!.getAttribute('aria-valuetext')).toBe(
      '0,50',
    );
  });

  it('moves a host aria-label onto the progressbar', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaProgress],
      html: `<empty-tortilla-progress aria-label="Upload" value="10"></empty-tortilla-progress>`,
    });
    expect(page.root!.hasAttribute('aria-label')).toBe(false);
    expect(page.root!.querySelector('[role="progressbar"]')!.getAttribute('aria-label')).toBe(
      'Upload',
    );
  });
});

describe('empty-tortilla-progress — named once', () => {
  it('a visible label names the bar by reference and is hidden as text, so it is read once', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaProgress],
      html: `<empty-tortilla-progress label="Uploading" value="60"></empty-tortilla-progress>`,
    });
    const label = page.root!.querySelector('[data-part="label"]')!;
    const bar = page.root!.querySelector('[role="progressbar"]')!;
    expect(label.id).toBeTruthy();
    expect(label.getAttribute('aria-hidden')).toBe('true');
    expect(bar.getAttribute('aria-labelledby')).toBe(label.id);
    expect(bar.hasAttribute('aria-label')).toBe(false);
  });

  it('without a label the bar keeps its aria-label (ariaLabel, else "Loading")', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaProgress],
      html: `<empty-tortilla-progress value="60"></empty-tortilla-progress>`,
    });
    const bar = page.root!.querySelector('[role="progressbar"]')!;
    expect(bar.getAttribute('aria-label')).toBe('Loading');
    expect(bar.hasAttribute('aria-labelledby')).toBe(false);
  });

  it('an ariaLabel wins over the visible label, which is then read as text', async () => {
    const page = await newSpecPage({
      components: [EmptyTortillaProgress],
      html: `<empty-tortilla-progress label="Uploading" aria-label="Upload of report.pdf" value="60"></empty-tortilla-progress>`,
    });
    const bar = page.root!.querySelector('[role="progressbar"]')!;
    expect(bar.getAttribute('aria-label')).toBe('Upload of report.pdf');
    expect(page.root!.querySelector('[data-part="label"]')!.hasAttribute('aria-hidden')).toBe(
      false,
    );
  });
});
