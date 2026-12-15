import { useSyncExternalStore } from 'react';
import { getLang, setLang, subscribeLang, t } from './i18n';

/** Berlangganan bahasa aktif; mengubah bahasa me-render ulang pemanggilnya. */
export function useLang() {
  return useSyncExternalStore(subscribeLang, getLang, getLang);
}

/** `const t = useT()` — kamus ikut berubah saat bahasa diganti. */
export function useT() {
  useLang();
  return t;
}

export { setLang };