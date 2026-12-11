"use client";

import React from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { Language, TRANSLATIONS } from "@/lib/i18n";
import { LanguageToggle } from "@/components/LanguageToggle";
import { ThemeToggle } from "@/components/ThemeToggle";
import { GuidanceModal } from "@/components/GuidanceModal";

interface TopBarProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  onBackToLogin: () => void;
}

const navContainerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.065,
      delayChildren: 0.02,
    },
  },
};

const navStaggerDownVariants = {
  hidden: { opacity: 0, y: -14, filter: "blur(2px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: {
      duration: 0.46,
      ease: [0.16, 1, 0.3, 1] as const,
    },
  },
};

export function TopBar({ lang, onChangeLang, onBackToLogin }: TopBarProps) {
  const t = TRANSLATIONS[lang].topbar;

  return (
    <header className="relative z-50 w-full px-3.5 sm:px-6 lg:px-8 pt-4 sm:pt-5 pb-1">
      <motion.div
        variants={navContainerVariants}
        initial="hidden"
        animate="visible"
        className="mx-auto max-w-[1200px] flex items-center justify-between gap-2 sm:gap-3"
      >
        {/* Brand Logo (1st from left) */}
        <motion.div
          variants={navStaggerDownVariants}
          className="flex items-center gap-2 sm:gap-2.5 min-w-0"
        >
          <div className="relative w-6 h-6 sm:w-7 sm:h-7 shrink-0">
            <Image
              src="/logo/Logo_revou.png"
              alt="RevoU Logo"
              fill
              sizes="28px"
              className="object-contain"
              preload
            />
          </div>
          <span className="font-semibold text-[16.5px] sm:text-[20px] tracking-tight text-[#1D1D1F] dark:text-white truncate">
            Prompt Studio
          </span>
        </motion.div>

        {/* Controls (2nd -> 5th from left to right) */}
        <div className="flex items-center flex-nowrap shrink-0 justify-end gap-1.5 sm:gap-2">
          <motion.div variants={navStaggerDownVariants}>
            <GuidanceModal lang={lang} />
          </motion.div>
          <motion.div variants={navStaggerDownVariants}>
            <LanguageToggle lang={lang} onChange={onChangeLang} />
          </motion.div>
          <motion.div variants={navStaggerDownVariants}>
            <ThemeToggle />
          </motion.div>
          <motion.button
            variants={navStaggerDownVariants}
            type="button"
            aria-label={t.back}
            onClick={onBackToLogin}
            className="inline-flex h-9 items-center justify-center gap-1.5 px-2.5 min-[420px]:px-3.5 rounded-full border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] hover:bg-neutral-50 dark:hover:bg-[#1c1c1c] text-[#1D1D1F]/80 dark:text-neutral-200 hover:text-[#1D1D1F] dark:hover:text-white text-[13px] font-medium transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden min-[420px]:inline">{t.back}</span>
          </motion.button>
        </div>
      </motion.div>
    </header>
  );
}
