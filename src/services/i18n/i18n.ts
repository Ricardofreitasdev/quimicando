import type { Locale, LocalizedText } from '../../config/locales';
import englishTranslations from './en.json';
import portugueseTranslations from './pt-BR.json';

export type TranslationKey = keyof typeof portugueseTranslations;
export type TranslationParameters = Readonly<Record<string, string | number>>;

const portugueseByKey: Record<TranslationKey, string> = portugueseTranslations;

/** O português é completo; outros idiomas podem ser parciais e caem no português. */
const translationsByLocale: Record<Locale, Partial<Record<TranslationKey, string>>> = {
  'pt-BR': portugueseByKey,
  en: englishTranslations,
};

const placeholderPattern = /\{(\w+)\}/g;

let currentLocale: Locale = 'pt-BR';

export function setLocale(locale: Locale): void {
  currentLocale = locale;
}

export function getLocale(): Locale {
  return currentLocale;
}

/** Traduz uma chave e substitui marcadores como {name} pelos parâmetros. */
export function translate(key: TranslationKey, parameters: TranslationParameters = {}): string {
  const template = translationsByLocale[currentLocale][key] ?? portugueseByKey[key];
  return template.replace(placeholderPattern, (placeholder, parameterName: string) => {
    const parameterValue = parameters[parameterName];
    return parameterValue === undefined ? placeholder : String(parameterValue);
  });
}

export function localize(text: LocalizedText): string {
  return text[currentLocale];
}
