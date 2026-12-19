import { MockWindow } from '@stencil/core/mock-doc';
import {
  htmlToText,
  isSanitized,
  sanitizeHtml,
  sanitizeUrl,
  setTrustedHTML,
  trustedHTML,
} from './sanitize-html';

// A util spec has no page: give the sanitiser the same mock document a component spec has.
beforeAll(() => {
  const win = new MockWindow();
  (globalThis as any).window = win;
  (globalThis as any).document = win.document;
});

describe('sanitizeHtml', () => {
  it('lets a legitimate document through unchanged', () => {
    const doc =
      '<p>Hello <strong>there</strong>, <em>you</em> and <a href="https://example.com" title="x">us</a>.</p>' +
      '<ul><li>one</li><li>two</li></ul><blockquote><p>quoted</p></blockquote>' +
      '<pre><code class="lang-js">const a = 1;</code></pre><p>a<br>b</p>';
    expect(sanitizeHtml(doc)).toBe(doc);
  });

  it('keeps mention chips: a span with data-* attributes and contenteditable="false"', () => {
    const chip =
      '<p>Ping <span data-part="mention" data-trigger="@" data-value="ada" contenteditable="false" class="chip">@Ada</span> now</p>';
    expect(sanitizeHtml(chip)).toBe(chip);
    // contenteditable may only ever switch editing off.
    expect(sanitizeHtml('<span contenteditable="true">x</span>')).toBe('<span>x</span>');
  });

  it('drops scripts with their content, and every on* handler', () => {
    expect(sanitizeHtml('<p>a</p><script>alert(1)</script><p>b</p>')).toBe('<p>a</p><p>b</p>');
    expect(sanitizeHtml('<p onclick="alert(1)" onmouseover="x()">a</p>')).toBe('<p>a</p>');
    expect(sanitizeHtml('<img src="x" onerror="alert(1)">')).toBe('');
    expect(sanitizeHtml('<b ONERROR="alert(1)">bold</b>')).toBe('<b>bold</b>');
  });

  it('refuses dangerous URL schemes on href, however they are spelt', () => {
    expect(sanitizeHtml('<a href="javascript:alert(1)">x</a>')).toBe('<a>x</a>');
    expect(sanitizeHtml('<a href="JaVaScRiPt:alert(1)">x</a>')).toBe('<a>x</a>');
    expect(sanitizeHtml('<a href="&#106;avascript:alert(1)">x</a>')).toBe('<a>x</a>');
    expect(sanitizeHtml('<a href="java&#09;script:alert(1)">x</a>')).toBe('<a>x</a>');
    expect(sanitizeHtml('<a href=" &#14; javascript:alert(1)">x</a>')).toBe('<a>x</a>');
    expect(sanitizeHtml('<a href="data:text/html,<script>alert(1)</script>">x</a>')).toBe(
      '<a>x</a>',
    );
    expect(sanitizeHtml('<a href="vbscript:msgbox(1)">x</a>')).toBe('<a>x</a>');
    expect(sanitizeHtml('<a href="/docs#a">x</a>')).toBe('<a href="/docs#a">x</a>');
    expect(sanitizeHtml('<a href="mailto:a@b.c">x</a>')).toBe('<a href="mailto:a@b.c">x</a>');
  });

  it('drops svg and math with their content (foreign content changes the parser)', () => {
    expect(sanitizeHtml('<p>a</p><svg onload="alert(1)"><a href="javascript:x">b</a></svg>')).toBe(
      '<p>a</p>',
    );
    expect(sanitizeHtml('<math><mi xlink:href="javascript:alert(1)">x</mi></math>')).toBe('');
  });

  it('drops style, iframe, object, embed, template, comments and style attributes', () => {
    expect(sanitizeHtml('<style>p{color:red}</style><p style="color:expression(1)">a</p>')).toBe(
      '<p>a</p>',
    );
    expect(sanitizeHtml('<iframe src="javascript:1"></iframe><object data="x"></object>')).toBe('');
    expect(sanitizeHtml('<embed src="x"><template><script>1</script></template>')).toBe('');
    expect(sanitizeHtml('<p>a<!-- <script>alert(1)</script> -->b</p>')).toBe('<p>ab</p>');
  });

  it('survives the noscript mutation trick and nested script tags', () => {
    const out = sanitizeHtml(
      '<noscript><p title="</noscript><img src=x onerror=alert(1)>">x</p></noscript>',
    );
    expect(out).not.toContain('onerror');
    expect(out).not.toContain('<img');
    expect(out).not.toContain('noscript');
    const nested = sanitizeHtml('<p><scr<script>ipt>alert(1)</script></p>');
    expect(nested).not.toContain('<script');
    expect(nested).not.toContain('alert(1)</script>');
    // Whatever text survives is escaped, so a second parse cannot grow an element out of it.
    expect(sanitizeHtml(nested)).toBe(nested);
  });

  it('unwraps unknown elements but keeps their text, and drops ids and names (clobbering)', () => {
    expect(sanitizeHtml('<section><p>cell</p></section>')).toBe('<div><p>cell</p></div>');
    expect(sanitizeHtml('<form><input value="x"><button>go</button></form>')).toBe('go');
    expect(sanitizeHtml('<p id="location" name="cookie">a</p>')).toBe('<p>a</p>');
    expect(sanitizeHtml('<div lang="fr" dir="rtl">a</div>')).toBe(
      '<div lang="fr" dir="rtl">a</div>',
    );
  });

  it('keeps only the data-* attributes mention chips use, unless told otherwise', () => {
    // Script gadgets for libraries on the page (Knockout, htmx, Bootstrap) are dropped.
    expect(
      sanitizeHtml(
        '<span data-bind="html: x" data-hx-get="/x" data-hx-trigger="load" data-bs-html="true">a</span>',
      ),
    ).toBe('<span>a</span>');
    expect(sanitizeHtml('<span data-part="mention" data-x="1">a</span>')).toBe(
      '<span data-part="mention">a</span>',
    );
    expect(sanitizeHtml('<span data-x="1">a</span>', { allowDataAttributes: true })).toBe(
      '<span data-x="1">a</span>',
    );
    expect(
      sanitizeHtml('<span data-x="1" data-y="2">a</span>', { allowDataAttributes: ['data-x'] }),
    ).toBe('<span data-x="1">a</span>');
  });

  it('keeps a pasted table readable: a block per row, a tab between cells', () => {
    const table =
      '<table><tr><td>Name</td><td>Age</td></tr><tr><td>Ada</td><td>36</td></tr></table>';
    // (mock-doc serialises the tab as a space; a browser keeps it, see rich-text.e2e.ts.)
    expect(sanitizeHtml(table)).toMatch(/^<div>Name\s+Age<\/div><div>Ada\s+36<\/div>$/);
    expect(htmlToText(table)).toBe('Name\tAge\nAda\t36');
    expect(htmlToText('<dl><dt>Term</dt><dd>Meaning</dd></dl>')).toBe('Term\nMeaning');
  });

  it('forces noopener noreferrer on links that open a new tab and refuses other targets', () => {
    expect(sanitizeHtml('<a href="https://x.y" target="_blank">x</a>')).toBe(
      '<a href="https://x.y" target="_blank" rel="noopener noreferrer">x</a>',
    );
    expect(sanitizeHtml('<a href="https://x.y" target="_blank" rel="nofollow">x</a>')).toBe(
      '<a href="https://x.y" target="_blank" rel="nofollow noopener noreferrer">x</a>',
    );
    expect(sanitizeHtml('<a href="https://x.y" target="frame1">x</a>')).toBe(
      '<a href="https://x.y">x</a>',
    );
  });

  it('is idempotent', () => {
    for (const input of [
      '<p>x <b>y</b> <a href="javascript:1">z</a> <i>w</i></p>',
      '<p>a<table><tr><td><p>b</p></td></tr></table></p>',
      '<a href="/x">a<table><tr><td><a href="/y">b</a></td></tr></table></a>',
      '<h1>a<section><h2>b</h2></section></h1>',
      '<ul><li>a<section><li>b</li></section></li></ul>',
    ]) {
      const once = sanitizeHtml(input);
      expect(sanitizeHtml(once)).toBe(once);
    }
  });

  it('takes its allowlists from the options', () => {
    const html = '<p>a</p><img src="https://x.y/i.png" alt="i" width="2"><h2>t</h2>';
    expect(sanitizeHtml(html)).toBe('<p>a</p><h2>t</h2>');
    expect(
      sanitizeHtml(html, {
        allowedTags: ['p', 'img'],
        allowedAttributes: { img: ['src', 'alt'] },
      }),
    ).toBe('<p>a</p><img src="https://x.y/i.png" alt="i">t');
    expect(sanitizeHtml('<span data-x="1">a</span>', { allowDataAttributes: false })).toBe(
      '<span>a</span>',
    );
    expect(sanitizeHtml('<a href="ftp://x">a</a>', { allowedSchemes: ['ftp:'] })).toBe(
      '<a href="ftp://x">a</a>',
    );
  });

  it('returns an empty string for nothing', () => {
    expect(sanitizeHtml('')).toBe('');
  });
});

describe('isSanitized', () => {
  const tree = (html: string) => {
    const div = document.createElement('div');
    div.innerHTML = html;
    return div;
  };
  it('is true only for markup the sanitiser would keep as it is', () => {
    expect(isSanitized(tree('<p>a <b>b</b> <a href="/x">c</a></p>'), {}, false)).toBe(true);
    expect(isSanitized(tree('<p onclick="x()">a</p>'), {}, false)).toBe(false);
    expect(isSanitized(tree('<img src="x">'), {}, false)).toBe(false);
    expect(isSanitized(tree('<a href="javascript:1">x</a>'), {}, false)).toBe(false);
    expect(isSanitized(tree('<a href="/x" target="_blank">x</a>'), {}, false)).toBe(false);
    expect(isSanitized(tree('<span data-x="1">a</span>'), {}, false)).toBe(false);
    expect(isSanitized(tree('<p>a<!-- c --></p>'), {}, false)).toBe(false);
    expect(
      isSanitized(
        tree('<img src="https://x.y/i.png">'),
        { allowedTags: ['img'], allowedAttributes: { img: ['src'] } },
        false,
      ),
    ).toBe(true);
  });
});

describe('Trusted Types', () => {
  afterEach(() => delete (globalThis as any).trustedTypes);
  it('passes strings through where the page has no Trusted Types', () => {
    expect(trustedHTML('<b>x</b>')).toBe('<b>x</b>');
    const div = document.createElement('div');
    setTrustedHTML(div, '<b>x</b>');
    expect(div.innerHTML).toBe('<b>x</b>');
  });
});

describe('sanitizeUrl', () => {
  it('strips the characters browsers strip before reading the scheme', () => {
    expect(sanitizeUrl('java\tscript:alert(1)')).toBeUndefined();
    expect(sanitizeUrl('\u0001javascript:alert(1)')).toBeUndefined();
    expect(sanitizeUrl('  https://x.y/a b ')).toBe('https://x.y/a b');
    expect(sanitizeUrl('//cdn.example/x')).toBe('//cdn.example/x');
    expect(sanitizeUrl('')).toBeUndefined();
  });
});

describe('htmlToText', () => {
  it('turns blocks and breaks into newlines and decodes entities', () => {
    expect(htmlToText('<p>Hello <b>there</b></p><p>a&amp;b<br>c</p>')).toBe('Hello there\na&b\nc');
    expect(htmlToText('<ul><li>one</li><li>two</li></ul>')).toBe('one\ntwo');
    expect(htmlToText('<div>x</div><div><br></div>')).toBe('x\n');
    expect(htmlToText('<script>alert(1)</script>plain')).toBe('plain');
    expect(htmlToText('')).toBe('');
  });
});
