"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { QuestionMark, X } from "lucide-react";
import { Language, TRANSLATIONS } from "@/lib/i18n";

interface GuidanceModalProps {
  lang: Language;
}

const emptySubscribe = () => () => {};
const getClientMounted = () => true;
const getServerMounted = () => false;

const MODAL_SWIPE_DURATION = 0.44;

const getColumnVariants = (delayChildren: number) => ({
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.055,
      delayChildren,
    },
  },
});

const staggerUpVariants = {
  hidden: { opacity: 0, y: 16, filter: "blur(3px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: {
      duration: 0.5,
      ease: [0.16, 1, 0.3, 1] as const,
    },
  },
};

export function GuidanceModal({ lang }: GuidanceModalProps) {
  const t = TRANSLATIONS[lang].topbar.guidance;
  const mounted = useSyncExternalStore(
    emptySubscribe,
    getClientMounted,
    getServerMounted
  );
  const [isOpen, setIsOpen] = useState(false);

  // Keyboard shortcut: Escape to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const modalPortal = mounted
    ? createPortal(
        <AnimatePresence>
          {isOpen && (
            <motion.div
              key="guidance-modal-container"
              initial={{ opacity: 1 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 1, transition: { duration: 0.34 } }}
              className="fixed inset-0 z-[99999999] flex items-center justify-center p-3 sm:p-4 select-none"
            >
              {/* Frosted Glass Backdrop Overlay */}
              <motion.div
                key="guidance-modal-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.3 } }}
                transition={{ duration: 0.28, ease: "easeOut" }}
                onClick={() => setIsOpen(false)}
                className="fixed inset-0 transition-all duration-300 bg-black/[0.06] dark:bg-black/25 backdrop-blur-[5px]"
              />

              {/* Centered Horizontal Modal Card with Curtain Swipe Down / Up (flat, borderless) */}
              <motion.div
                key="guidance-modal-card"
                role="dialog"
                aria-modal="true"
                aria-label={t.button}
                initial={{
                  opacity: 1,
                  clipPath: "inset(0% 0% 100% 0% round 14px)",
                  y: -18,
                }}
                animate={{
                  opacity: 1,
                  clipPath: "inset(0% 0% 0% 0% round 14px)",
                  y: 0,
                }}
                exit={{
                  opacity: 1,
                  clipPath: "inset(0% 0% 100% 0% round 14px)",
                  y: -16,
                  transition: {
                    duration: 0.32,
                    ease: [0.4, 0, 0.2, 1],
                  },
                }}
                transition={{
                  duration: MODAL_SWIPE_DURATION,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="relative w-full max-w-[880px] max-h-[88dvh] sm:max-h-[85dvh] overflow-y-auto clean-scrollbar bg-white dark:bg-[#121212] rounded-[14px] shadow-none p-5 sm:p-7 lg:p-8 z-10 space-y-5 sm:space-y-6"
              >
                {/* Header: starts after modal swipe finishes */}
                <motion.div
                  variants={getColumnVariants(MODAL_SWIPE_DURATION)}
                  initial="hidden"
                  animate="visible"
                  className="flex items-center justify-between gap-4 pb-3.5 border-b border-neutral-200/80 dark:border-neutral-800"
                >
                  <motion.h2
                    variants={staggerUpVariants}
                    className="text-[22px] sm:text-[25px] font-semibold tracking-tight text-[#1D1D1F] dark:text-[#F3F3F3]"
                  >
                    {t.button}
                  </motion.h2>

                  <motion.button
                    variants={staggerUpVariants}
                    type="button"
                    onClick={() => setIsOpen(false)}
                    aria-label="Close"
                    className="h-9 w-9 rounded-[8px] bg-[#f4f4f2] dark:bg-[#1c1c1c] hover:bg-[#eaeae7] dark:hover:bg-[#262626] text-neutral-500 hover:text-[#1D1D1F] dark:text-neutral-400 dark:hover:text-[#F3F3F3] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </motion.button>
                </motion.div>

                {/* Horizontal 3-Column Body: staggered sequentially after modal settles */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 lg:gap-7 items-start">
                  {/* Column 1: Workflow Steps */}
                  <motion.div
                    variants={getColumnVariants(MODAL_SWIPE_DURATION + 0.05)}
                    initial="hidden"
                    animate="visible"
                    className="md:col-span-4 space-y-2.5"
                  >
                    {t.workflowSteps.map((step) => (
                      <motion.div
                        key={step}
                        variants={staggerUpVariants}
                        className="px-4 py-3 rounded-[8px] bg-[#f4f4f2] dark:bg-[#1b1b1b] text-[14px] sm:text-[14.5px] font-medium text-[#1D1D1F] dark:text-[#F3F3F3]"
                      >
                        {step}
                      </motion.div>
                    ))}
                  </motion.div>

                  {/* Column 2: Tips */}
                  <motion.div
                    variants={getColumnVariants(MODAL_SWIPE_DURATION + 0.12)}
                    initial="hidden"
                    animate="visible"
                    className="md:col-span-4 pt-5 border-t border-neutral-200/70 dark:border-neutral-800/80 md:pt-0 md:border-t-0 md:pl-5 md:border-l md:border-neutral-200/70 dark:md:border-neutral-800/80"
                  >
                    <motion.p
                      variants={staggerUpVariants}
                      className="text-[14px] font-semibold text-[#1D1D1F] dark:text-[#F3F3F3] mb-3"
                    >
                      {t.tipsTitle}
                    </motion.p>
                    <ul className="space-y-2.5">
                      {t.tipsItems.map((tip) => (
                        <motion.li
                          key={tip}
                          variants={staggerUpVariants}
                          className="text-[13.5px] sm:text-[14px] leading-[1.55] text-[#1D1D1F]/75 dark:text-[#F3F3F3]/75 flex items-start gap-2.5"
                        >
                          <span className="mt-[7px] h-1.5 w-1.5 rounded-full bg-neutral-400 dark:bg-neutral-500 shrink-0" />
                          <span>{tip}</span>
                        </motion.li>
                      ))}
                    </ul>
                  </motion.div>

                  {/* Column 3: Usage */}
                  <motion.div
                    variants={getColumnVariants(MODAL_SWIPE_DURATION + 0.19)}
                    initial="hidden"
                    animate="visible"
                    className="md:col-span-4 pt-5 border-t border-neutral-200/70 dark:border-neutral-800/80 md:pt-0 md:border-t-0 md:pl-5 md:border-l md:border-neutral-200/70 dark:md:border-neutral-800/80"
                  >
                    <motion.p
                      variants={staggerUpVariants}
                      className="text-[14px] font-semibold text-[#1D1D1F] dark:text-[#F3F3F3] mb-3"
                    >
                      {t.usageTitle}
                    </motion.p>
                    <ul className="space-y-2.5">
                      {t.usageItems.map((item) => (
                        <motion.li
                          key={item}
                          variants={staggerUpVariants}
                          className="text-[14px] leading-[1.55] text-[#1D1D1F]/75 dark:text-[#F3F3F3]/75 flex items-start gap-2.5"
                        >
                          <span className="mt-[7px] h-1.5 w-1.5 rounded-full bg-[#E5BC10] dark:bg-[#ffd100] shrink-0" />
                          <span>{item}</span>
                        </motion.li>
                      ))}
                    </ul>
                  </motion.div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )
    : null;

  return (
    <>
      <button
        type="button"
        onMouseEnter={() => setIsOpen(true)}
        onClick={() => setIsOpen(true)}
        aria-label={t.button}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className={`relative inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors cursor-pointer ${
          isOpen
            ? "border-neutral-300 dark:border-neutral-700 bg-neutral-100 dark:bg-white/[0.12] text-[#1D1D1F] dark:text-[#F3F3F3]"
            : "border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] hover:bg-neutral-50 dark:hover:bg-[#1c1c1c] text-[#1D1D1F] dark:text-[#F3F3F3]"
        }`}
      >
        <QuestionMark className="w-[17px] h-[17px]" strokeWidth={2.25} />
        <span className="sr-only">{t.button}</span>
      </button>

      {modalPortal}
    </>
  );
}
