declare module "text-to-svg" {
  export interface TextToSVGOptions {
    x?: number;
    y?: number;
    fontSize?: number;
    kerning?: boolean;
    letterSpacing?: number;
    tracking?: number;
    anchor?: string;
    attributes?: Record<string, string>;
  }
  export interface TextToSVGMetrics {
    x: number;
    y: number;
    baseline: number;
    width: number;
    height: number;
    ascender: number;
    descender: number;
  }
  export default class TextToSVG {
    static loadSync(file?: string): TextToSVG;
    getD(text: string, options?: TextToSVGOptions): string;
    getPath(text: string, options?: TextToSVGOptions): string;
    getSVG(text: string, options?: TextToSVGOptions): string;
    getMetrics(text: string, options?: TextToSVGOptions): TextToSVGMetrics;
    getWidth(text: string, options?: TextToSVGOptions): number;
    getHeight(fontSize?: number): number;
  }
}
