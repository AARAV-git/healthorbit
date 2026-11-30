import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './en.json';
import hi from './hi.json';
import mr from './mr.json';

const saved = typeof localStorage !== 'undefined' ? localStorage.getItem('ho_lang') : null;

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, hi: { translation: hi }, mr: { translation: mr } },
  lng: saved ?? 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

i18n.on('languageChanged', (lng) => {
  try { localStorage.setItem('ho_lang', lng); } catch { /* ignore */ }
  document.documentElement.lang = lng;
});

export default i18n;
