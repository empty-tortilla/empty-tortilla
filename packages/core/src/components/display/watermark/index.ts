export { EmptyTortillaWatermark } from './watermark';

export interface WatermarkProps {
  text?: string;
  texts?: string[];
  image?: string;
  imageWidth?: number;
  imageHeight?: number;
  rotate?: number;
  gapX?: number;
  gapY?: number;
  offsetX?: number;
  offsetY?: number;
  fontSize?: number;
  fontFamily?: string;
  fontWeight?: string;
  color?: string;
  opacity?: number;
  zIndex?: number;
  announce?: boolean;
  outerClass?: string;
  overlayClass?: string;
}
