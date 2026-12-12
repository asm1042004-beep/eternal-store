import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import ar from '../locales/ar';
import en from '../locales/en';

const dicts = { ar, en };
const LangContext = createContext(null);
const KEY = 'eternal_lang';

function initialLang() {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'ar' || saved === 'en') return saved;
  } catch { /* storage unavailable */ }
  return 'ar';
}

export function LangProvider({ children }) {
  const [lang, setLang] = useState(initialLang);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    try { localStorage.setItem(KEY, lang); } catch { /* ignore */ }
  }, [lang]);

  const t = useCallback(
    (path, vars) => {
      const val = path.split('.').reduce((o, k) => (o == null ? o : o[k]), dicts[lang]);
      if (typeof val !== 'string') return path;
      return vars ? val.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '') : val;
    },
    [lang]
  );
  // L(product, 'name') -> product.nameAr or product.nameEn
  const L = useCallback((obj, base) => (obj ? obj[base + (lang === 'ar' ? 'Ar' : 'En')] || obj[base + 'Ar'] || obj[base + 'En'] || '' : ''), [lang]);
  const toggle = useCallback(() => setLang((l) => (l === 'ar' ? 'en' : 'ar')), []);

  const value = useMemo(() => ({ lang, dir: lang === 'ar' ? 'rtl' : 'ltr', t, L, toggle }), [lang, t, L, toggle]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);
