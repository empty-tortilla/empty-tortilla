export { EmptyTortillaCodeBlock } from './code-block';

export interface CodeBlockProps {
  code?: string;
  language?: string;
  showLineNumbers?: boolean;
  startLine?: number;
  wrap?: boolean;
  maxHeight?: string;
  label?: string;
  outerClass?: string;
  preClass?: string;
  codeClass?: string;
  lineNumbersClass?: string;
  actionsClass?: string;
}
