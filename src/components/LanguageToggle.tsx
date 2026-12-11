"use client";

import React from "react";
import { Language } from "@/lib/i18n";

interface LanguageToggleProps {
  lang: Language;
  onChange: (lang: Language) => void;
}

export function LanguageToggle({ lang, onChange }: LanguageToggleProps) {
  return (
    <div
      role="group"
      aria-label="Language switcher"
      className="relative inline-flex h-9 items-center rounded-full border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] p-1 transition-colors"
    >
      <button
        type="button"
        onClick={() => onChange("id")}
        className={`relative z-10 flex h-7 w-8 items-center justify-center rounded-full text-[11px] font-semibold tracking-wide transition-colors cursor-pointer ${
          lang === "id"
            ? "text-[#1D1D1F] dark:text-[#ffd100]"
            : "text-neutral-500 hover:text-[#1D1D1F] dark:text-neutral-400 dark:hover:text-white"
        }`}
      >
        ID
      </button>
      <button
        type="button"
        onClick={() => onChange("en")}
        className={`relative z-10 flex h-7 w-8 items-center justify-center rounded-full text-[11px] font-semibold tracking-wide transition-colors cursor-pointer ${
          lang === "en"
            ? "text-[#1D1D1F] dark:text-[#ffd100]"
            : "text-neutral-500 hover:text-[#1D1D1F] dark:text-neutral-400 dark:hover:text-white"
        }`}
      >
        EN
      </button>

      {/* Sliding background pill matching ThemeToggle */}
      <div
        className={`absolute left-1 top-1 h-7 w-8 rounded-full bg-[#FFE54C]/80 dark:bg-neutral-800 transition-transform duration-300 ease-out ${
          lang === "en" ? "translate-x-8" : "translate-x-0"
        }`}
      />
    </div>
  );
}
