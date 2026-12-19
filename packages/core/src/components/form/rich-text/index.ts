export { EmptyTortillaRichText } from './rich-text';
export type { RichTextMentionClick } from './rich-text';
export type { MentionOption, MentionQuery, MentionInsert } from '../../../utils/mention';
export {
  sanitizeHtml,
  sanitizeUrl,
  htmlToText,
  DEFAULT_ALLOWED_TAGS,
  DEFAULT_ALLOWED_ATTRIBUTES,
  DEFAULT_ALLOWED_SCHEMES,
  DEFAULT_DATA_ATTRIBUTES,
  TRUSTED_TYPES_POLICY,
  isSanitized,
  trustedHTML,
} from '../../../utils/sanitize-html';
export type { SanitizeHtmlOptions } from '../../../utils/sanitize-html';

export interface RichTextProps {
  label?: string;
  helperText?: string;
  errorText?: string;
  placeholder?: string;
  value?: string;
  defaultValue?: string;
  invalid?: boolean;
  disabled?: boolean;
  required?: boolean;
  readonly?: boolean;
  sanitize?: boolean;
  sanitizeOptions?: import('../../../utils/sanitize-html').SanitizeHtmlOptions | string;
  name?: string;
  ariaLabel?: string | null;
  ariaLabelledby?: string;
  inputId?: string;
  ariaDescribedby?: string;
  outerClass?: string;
  labelClass?: string;
  inputWrapperClass?: string;
  inputClass?: string;
  helperClass?: string;
  errorClass?: string;
}
