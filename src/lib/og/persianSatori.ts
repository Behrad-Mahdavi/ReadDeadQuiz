import { PersianShaper } from 'arabic-persian-reshaper';
import bidiFactory from 'bidi-js';

const bidi = bidiFactory();

/**
 * Shapes Persian/Arabic characters into Unicode Presentation Forms-B
 * and reorders mixed RTL/LTR runs into visual LTR order for Satori/ImageResponse.
 */
export function shapePersianForSatori(text: string): string {
  if (!text) return '';

  return text
    .split('\n')
    .map((line) => {
      if (!line.trim()) return line;
      const shaped = PersianShaper.convertArabic(line);
      const levels = bidi.getEmbeddingLevels(shaped, 'rtl');
      return bidi.getReorderedString(shaped, levels);
    })
    .join('\n');
}
