import type { TranslationKey } from '../translations/keys';
export interface TranslationEntry {
  id: TranslationKey;
  en: string;
  ja: string;
}
export interface Translator {
  t(id: TranslationKey, locale?: 'ja' | 'en', values?: Record<string, string | number>): string;
  text(source: string, locale: 'ja' | 'en'): string;
  has(source: string): boolean;
}
export declare function normalize(source: string): string;
export declare function createTranslator(entries: TranslationEntry[]): Translator;
