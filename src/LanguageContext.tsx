import { createContext, useContext, useState, ReactNode } from "react";

type Lang = "ar" | "en";

interface LangContextType {
  lang: Lang;
  toggleLang: () => void;
  t: (ar: string, en: string) => string;
  isRTL: boolean;
}

const LangContext = createContext<LangContextType>({
  lang: "ar",
  toggleLang: () => {},
  t: (ar) => ar,
  isRTL: true,
});

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => {
    return (localStorage.getItem("saqr_lang") as Lang) || "ar";
  });

  function toggleLang() {
    setLang((prev) => {
      const next = prev === "ar" ? "en" : "ar";
      localStorage.setItem("saqr_lang", next);
      return next;
    });
  }

  function t(ar: string, en: string) {
    return lang === "ar" ? ar : en;
  }

  return (
    <LangContext.Provider value={{ lang, toggleLang, t, isRTL: lang === "ar" }}>
      {children}
    </LangContext.Provider>
  );
}

export function useLang() {
  return useContext(LangContext);
}
