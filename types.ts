
export enum Language {
  ITALIAN = 'it',
  CHINESE = 'zh'
}

export interface TranslationResult {
  translatedText: string;
  pronunciation?: string;
  culturalNotes?: string;
  examples?: { original: string; translated: string }[];
}

export type AppMode = 'text' | 'voice' | 'image';

export interface HistoryItem {
  id: string;
  sourceText: string;
  translatedText: string;
  sourceLang: Language;
  targetLang: Language;
  timestamp: number;
}
