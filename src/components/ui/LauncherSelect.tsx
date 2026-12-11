"use client";

import React, { useState, useRef, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Check } from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
  icon?: React.ReactNode;
  badge?: string;
}

interface LauncherSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: (string | SelectOption)[];
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  dropUp?: boolean;
}

export function LauncherSelect({
  value,
  onChange,
  options,
  placeholder = "Select...",
  className = "",
  disabled = false,
  dropUp,
}: LauncherSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [openUpwards, setOpenUpwards] = useState(dropUp ?? false);
  const containerRef = useRef<HTMLDivElement>(null);

  const normalizedOptions: SelectOption[] = options.map((opt) =>
    typeof opt === "string" ? { value: opt, label: opt } : opt
  );

  const selectedOption = normalizedOptions.find((opt) => opt.value === value);

  const calculatePlacement = () => {
    if (dropUp) {
      setOpenUpwards(true);
      return;
    }
    if (!containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const dropdownHeight = Math.min(normalizedOptions.length * 36 + 16, 224);

    let spaceBelow = window.innerHeight - rect.bottom;

    let parent = containerRef.current.parentElement;
    while (parent && parent !== document.body) {
      const style = window.getComputedStyle(parent);
      if (/(auto|scroll|hidden)/.test(style.overflow + style.overflowY)) {
        const parentRect = parent.getBoundingClientRect();
        const spaceBelowInParent = parentRect.bottom - rect.bottom;
        spaceBelow = Math.min(spaceBelow, spaceBelowInParent);
        break;
      }
      parent = parent.parentElement;
    }

    if (spaceBelow < dropdownHeight && rect.top > dropdownHeight) {
      setOpenUpwards(true);
    } else {
      setOpenUpwards(false);
    }
  };

  const handleToggle = () => {
    if (disabled) return;
    if (!isOpen) {
      calculatePlacement();
    }
    setIsOpen((prev) => !prev);
  };

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div
      className={`relative w-full ${isOpen ? "z-50" : "z-auto"} ${className}`}
      ref={containerRef}
    >
      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={handleToggle}
        className={`w-full h-12 px-4 text-[15.5px] font-normal tracking-[-0.01em] rounded-[9px] border flex items-center justify-between transition-colors duration-100 cursor-pointer text-left ${isOpen
          ? "border-[#1D1D1F]/70 dark:border-white/35 bg-neutral-50 dark:bg-white/[0.08]"
          : "border-neutral-300 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-white/[0.22] bg-white dark:bg-[#141414]"
          } ${selectedOption || value
            ? "text-[#1D1D1F] dark:text-[#F3F3F3]"
            : "text-neutral-400 dark:text-neutral-500"
          } shadow-2xs`}
      >
        <span className="truncate flex items-center gap-1.5">
          {selectedOption?.icon}
          {selectedOption ? selectedOption.label : value ? value : placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-neutral-400 transition-transform duration-150 shrink-0 ml-2 ${isOpen ? "rotate-180 text-neutral-700 dark:text-neutral-200" : ""
            }`}
        />
      </button>

      {/* Custom Dropdown Popover */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{
              opacity: 0,
              scale: 0.97,
              y: openUpwards ? 4 : -4,
            }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{
              opacity: 0,
              scale: 0.97,
              y: openUpwards ? 4 : -4,
            }}
            transition={{ duration: 0.12, ease: "easeOut" }}
            className={`absolute left-0 right-0 z-[9999] min-w-[140px] max-h-56 overflow-y-auto clean-scrollbar rounded-[8px] border border-neutral-200 dark:border-white/[0.12] bg-white/95 dark:bg-[#1c1c1c]/95 shadow-[0_4px_16px_rgba(0,0,0,0.06)] dark:shadow-[0_6px_18px_rgba(0,0,0,0.32)] p-1 backdrop-blur-md ${openUpwards
              ? "bottom-[calc(100%+4px)] origin-bottom"
              : "top-[calc(100%+4px)] origin-top"
              }`}
          >
            {normalizedOptions.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setIsOpen(false);
                  }}
                  className={`w-full px-3.5 py-2.5 text-[14.5px] rounded-[6px] flex items-center justify-between transition-colors duration-75 text-left cursor-pointer ${isSelected
                    ? "bg-neutral-100 dark:bg-white/[0.12] text-[#1D1D1F] dark:text-[#F3F3F3] font-medium"
                    : "text-[#1D1D1F]/80 dark:text-[#F3F3F3]/80 hover:bg-neutral-100/70 dark:hover:bg-white/[0.06] hover:text-[#1D1D1F] dark:hover:text-[#F3F3F3]"
                    }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    {opt.icon}
                    <span className="truncate">{opt.label}</span>
                    {opt.badge && (
                      <span className="text-[9px] px-1 py-0.2 rounded bg-neutral-200 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 font-mono">
                        {opt.badge}
                      </span>
                    )}
                  </div>
                  {isSelected && (
                    <Check className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400 shrink-0 ml-1.5" />
                  )}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
