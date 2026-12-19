/**
 * Typed digits in any numbering system, as `0`–`9` — the input-side twin of `formatNumber`
 * (utils/number-format), in a module of its own so the components that only *show* numbers do
 * not carry its table.
 */

/**
 * The zero of each decimal-digit run that a keyboard or `Intl` numbering system produces:
 * Arabic-Indic, Persian, N'Ko, the Indic scripts, Sinhala, Thai, Lao, Tibetan, Myanmar, Khmer,
 * Mongolian, Limbu, New Tai Lue, Tai Tham, Balinese, Sundanese, Lepcha, Ol Chiki, Vai,
 * Saurashtra, Kayah Li, Javanese, Myanmar Tai Laing, Cham, Meetei Mayek and fullwidth. Each run
 * is ten contiguous code points. Deliberately a table rather than `\p{Nd}`: the mathematical
 * digit block is fifty contiguous code points (bold, double-struck…), not one run of ten.
 */
const DIGIT_ZEROS = [
  0x0660, 0x06f0, 0x07c0, 0x0966, 0x09e6, 0x0a66, 0x0ae6, 0x0b66, 0x0be6, 0x0c66, 0x0ce6, 0x0d66,
  0x0de6, 0x0e50, 0x0ed0, 0x0f20, 0x1040, 0x1090, 0x17e0, 0x1810, 0x1946, 0x19d0, 0x1a80, 0x1a90,
  0x1b50, 0x1bb0, 0x1c40, 0x1c50, 0xa620, 0xa8d0, 0xa900, 0xa9d0, 0xa9f0, 0xaa50, 0xabf0, 0xff10,
];

const NON_ASCII_DIGIT = new RegExp(
  `[${DIGIT_ZEROS.map((z) => `\\u${z.toString(16).padStart(4, '0')}-\\u${(z + 9).toString(16).padStart(4, '0')}`).join('')}]`,
  'g',
);

/**
 * Typed or pasted text with every decimal digit of another numbering system replaced by its
 * ASCII `0`–`9` — what a Persian or Arabic keyboard's number row, a Devanagari keypad or a
 * fullwidth IME sends for a digit. Every other character is kept, one for one (each of these
 * digits is a single UTF-16 unit), so a caret offset into the text still points at the same
 * place. A control that accepts digits (`input-otp`'s numeric mode, `input-mask`'s `9` token,
 * `number-field`) runs input through this before its digit test, so the digits a reader types
 * are not silently refused.
 */
export function toAsciiDigits(text: string): string {
  return text.replace(NON_ASCII_DIGIT, (d) => {
    const code = d.charCodeAt(0);
    let zero = 0;
    for (const z of DIGIT_ZEROS) if (code >= z && code <= z + 9) zero = z;
    return String(code - zero);
  });
}
