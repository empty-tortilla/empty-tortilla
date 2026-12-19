/** The formatting the chat composer's built-in rich toolbar offers. */
export type ComposerFormat = 'bold' | 'italic' | 'code' | 'link' | 'bulletList' | 'numberedList';

/** Accessible names of the built-in formatting buttons, keyed by format. */
export type ComposerFormatLabels = Partial<Record<ComposerFormat, string>>;

export const COMPOSER_FORMATS: ComposerFormat[] = [
  'bold',
  'italic',
  'code',
  'link',
  'bulletList',
  'numberedList',
];

export const DEFAULT_FORMAT_LABELS: Record<ComposerFormat, string> = {
  bold: 'Bold',
  italic: 'Italic',
  code: 'Code',
  link: 'Link',
  bulletList: 'Bulleted list',
  numberedList: 'Numbered list',
};

/** Formats that are one `execCommand` away; `code` and `link` need the selection read first. */
export const FORMAT_EXEC_COMMAND: Partial<Record<ComposerFormat, string>> = {
  bold: 'bold',
  italic: 'italic',
  bulletList: 'insertUnorderedList',
  numberedList: 'insertOrderedList',
};

/** Wording of the link panel the Link button opens. */
export interface ComposerLinkLabels {
  /** The address field's label. */
  url?: string;
  /** The address field's placeholder. */
  placeholder?: string;
  /** The button that adds (or updates) the link. */
  apply?: string;
  /** The button that closes the panel without changing anything. */
  cancel?: string;
  /** The button that unlinks the link the caret is in (shown only there). */
  remove?: string;
  /** Error shown when the address is not a web, mail or phone address. */
  invalid?: string;
}

export const DEFAULT_LINK_LABELS: Required<ComposerLinkLabels> = {
  url: 'Link address',
  placeholder: 'https://',
  apply: 'Add link',
  cancel: 'Cancel',
  remove: 'Remove link',
  invalid: 'Enter a web address, an email (mailto:) or a phone number (tel:)',
};

const SCHEMED = /^(https?:\/\/|mailto:|tel:)/i;
const BARE_HOST =
  /^(?:www\.)?[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+(?::\d+)?(?:[/?#]\S*)?$/i;

/**
 * The address a link panel entry stands for, or null when it is not one: `http(s)://`,
 * `mailto:` and `tel:` as typed; a bare host (`example.com/path`, `www.example.com`) gets
 * `https://`. Anything else — a `javascript:` URL, words, spaces — is refused.
 */
export function normalizeLinkUrl(raw: string): string | null {
  const text = (raw ?? '').trim();
  if (!text || /\s/.test(text)) return null;
  if (SCHEMED.test(text)) {
    if (/^mailto:/i.test(text)) return /^mailto:[^@\s]+@[^@\s]+$/i.test(text) ? text : null;
    if (/^tel:/i.test(text)) return /^tel:\+?[\d\-().]{3,}$/i.test(text) ? text : null;
    try {
      const url = new URL(text);
      return url.hostname ? text : null;
    } catch {
      return null;
    }
  }
  return BARE_HOST.test(text) ? `https://${text}` : null;
}
