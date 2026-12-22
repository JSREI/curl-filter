import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import enTranslations from './locales/en.json';
import zhTranslations from './locales/zh.json';

const resources = {
  en: {
    translation: enTranslations
  },
  zh: {
    translation: zhTranslations
  },
  'zh-CN': {
    translation: zhTranslations
  },
  'zh-TW': {
    translation: zhTranslations
  }
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    // 首次访问跟随浏览器语言；中文浏览器落到 zh，其余落到 en。
    // 之后以用户手动切换（缓存在 localStorage 的 i18nextLng）为准。
    fallbackLng: 'en',
    supportedLngs: ['zh', 'zh-CN', 'zh-TW', 'en'],
    nonExplicitSupportedLngs: true,
    debug: false,

    detection: {
      order: ['localStorage', 'navigator', 'htmlTag'],
      caches: ['localStorage'],
      lookupLocalStorage: 'i18nextLng',
    },

    interpolation: {
      escapeValue: false,
    },

    react: {
      useSuspense: false,
    }
  });

export default i18n;
