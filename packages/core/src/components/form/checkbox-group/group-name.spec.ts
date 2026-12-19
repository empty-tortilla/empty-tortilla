import { newSpecPage } from '@stencil/core/testing';
import { nameInnerGroup } from './group-name';

async function group(legend = '<legend id="lg">Fruit</legend>') {
  const page = await newSpecPage({
    components: [],
    html: `<div id="host"><fieldset>${legend}</fieldset></div>`,
  });
  const host = page.doc.querySelector('#host') as HTMLElement;
  const fieldset = host.querySelector('fieldset')!;
  return { host, fieldset };
}

describe('nameInnerGroup', () => {
  it('writes aria-label onto the inner fieldset and marks it as written here', async () => {
    const { host, fieldset } = await group();
    nameInnerGroup(host, 'Choose fruit', null);
    expect(fieldset.getAttribute('aria-label')).toBe('Choose fruit');
    expect(fieldset.getAttribute('data-group-name')).toBe('label');
  });

  it('writes aria-labelledby in place of the legend', async () => {
    const { host, fieldset } = await group();
    fieldset.setAttribute('aria-labelledby', 'lg');
    nameInnerGroup(host, 'Name', 'ext');
    expect(fieldset.getAttribute('aria-labelledby')).toBe('ext');
    expect(fieldset.getAttribute('data-group-name')).toBe('label labelledby');
  });

  it('clearing the props removes the label and gives aria-labelledby back to the legend', async () => {
    const { host, fieldset } = await group();
    nameInnerGroup(host, 'Name', 'ext');
    nameInnerGroup(host, null, undefined);
    expect(fieldset.hasAttribute('aria-label')).toBe(false);
    expect(fieldset.getAttribute('aria-labelledby')).toBe('lg');
    expect(fieldset.hasAttribute('data-group-name')).toBe(false);
  });

  it('removes aria-labelledby when the legend is empty', async () => {
    const { host, fieldset } = await group('<legend id="lg"> </legend>');
    nameInnerGroup(host, null, 'ext');
    nameInnerGroup(host, null, null);
    expect(fieldset.hasAttribute('aria-labelledby')).toBe(false);
  });

  it('never removes a name it did not write', async () => {
    const { host, fieldset } = await group();
    fieldset.setAttribute('aria-label', 'Theirs');
    fieldset.setAttribute('aria-labelledby', 'lg');
    nameInnerGroup(host, null, null);
    expect(fieldset.getAttribute('aria-label')).toBe('Theirs');
    expect(fieldset.getAttribute('aria-labelledby')).toBe('lg');
  });

  it('does not rewrite an unchanged name', async () => {
    const { host, fieldset } = await group();
    nameInnerGroup(host, 'A', 'ext');
    const set = vi.spyOn(fieldset, 'setAttribute');
    nameInnerGroup(host, 'A', 'ext');
    expect(set.mock.calls.filter(([n]) => n !== 'data-group-name')).toEqual([]);
  });

  it('does nothing before the fieldset renders', async () => {
    const page = await newSpecPage({ components: [], html: `<div id="host"></div>` });
    expect(() =>
      nameInnerGroup(page.doc.querySelector('#host') as HTMLElement, 'A', 'b'),
    ).not.toThrow();
  });
});
