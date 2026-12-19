export { EmptyTortillaFileUpload } from './file-upload';
export type { FileUploadState } from './file-upload';

export interface FileUploadProps {
  accept?: string;
  multiple?: boolean;
  maxSize?: number;
  maxFiles?: number;
  disabled?: boolean;
  readonly?: boolean;
  label?: string;
  helperText?: string;
  errorText?: string;
  invalid?: boolean;
  outerClass?: string;
  dropzoneClass?: string;
  fileListClass?: string;
  showStatus?: boolean;
  statusClass?: string;
  fileStatusClass?: string;
}
