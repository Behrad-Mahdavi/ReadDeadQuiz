declare module 'arabic-persian-reshaper' {
  export const PersianShaper: {
    convertArabic(text: string): string;
    convertArabicBack(text: string): string;
  };
  export const ArabicShaper: {
    convertArabic(text: string): string;
  };
}

declare module 'bidi-js' {
  export interface BidiEmbeddingLevelsResult {
    levels: Uint8Array;
    paragraphs: unknown[];
  }
  export interface BidiInstance {
    getEmbeddingLevels(text: string, direction?: 'ltr' | 'rtl' | 'auto'): BidiEmbeddingLevelsResult;
    getReorderedString(text: string, embeddingLevels: BidiEmbeddingLevelsResult): string;
  }
  export default function bidiFactory(): BidiInstance;
}
