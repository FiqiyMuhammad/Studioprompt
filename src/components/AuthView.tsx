"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { StudentUser } from "@/types/prompt";
import { TRANSLATIONS } from "@/lib/i18n";
import {
  loginStudent,
  registerStudent,
} from "@/lib/storage";
import { useTheme } from "@/components/ThemeProvider";

interface AuthViewProps {
  justSignedOut?: boolean;
  skipIntro?: boolean;
  onAuthenticated: (user: StudentUser) => void;
}

const formContainerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.065,
      delayChildren: 0.04,
    },
  },
};

const staggerUpVariants = {
  hidden: { opacity: 0, y: 16, filter: "blur(3px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: {
      duration: 0.52,
      ease: [0.16, 1, 0.3, 1] as const,
    },
  },
};

export function AuthView({
  justSignedOut = false,
  skipIntro = false,
  onAuthenticated,
}: AuthViewProps) {
  const t = TRANSLATIONS.en.auth;
  const { setTheme } = useTheme();

  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [dismissedSignOut, setDismissedSignOut] = useState(false);
  const [justRegistered, setJustRegistered] = useState(false);

  // Intro Preloader & Shared Logo Glide States
  const [introActive, setIntroActive] = useState(!skipIntro);
  const [logoCentered, setLogoCentered] = useState(!skipIntro);
  const [logoLanded, setLogoLanded] = useState(skipIntro);
  const [backdropVisible, setBackdropVisible] = useState(!skipIntro);
  const [targetInfo, setTargetInfo] = useState<{
    targetX: number;
    targetY: number;
    deltaX: number;
    deltaY: number;
    scale: number;
    size: number;
  } | null>(null);

  const logoRef = useRef<HTMLDivElement>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Always enforce light mode on the login page
  useEffect(() => {
    setTheme("light");
  }, [setTheme]);

  useEffect(() => {
    if (skipIntro || typeof window === "undefined") return;

    const computeTarget = () => {
      const targetEl = logoRef.current;
      if (!targetEl) return;

      const rect = targetEl.getBoundingClientRect();
      const screenCenterX = window.innerWidth / 2;
      const screenCenterY = window.innerHeight / 2;

      const isDesktop = window.innerWidth >= 1024;
      const initialLogoSize = isDesktop ? 96 : 80;
      const targetSize = rect.width || 32;
      const targetCenterX = rect.left + rect.width / 2;
      const targetCenterY = rect.top + rect.height / 2;

      setTargetInfo({
        targetX: targetCenterX,
        targetY: targetCenterY,
        deltaX: screenCenterX - targetCenterX,
        deltaY: screenCenterY - targetCenterY,
        scale: initialLogoSize / targetSize,
        size: targetSize,
      });
    };

    let active = true;
    const raf = requestAnimationFrame(computeTarget);
    window.addEventListener("resize", computeTarget);
    window.addEventListener("scroll", computeTarget, { passive: true });
    document.fonts?.ready
      .then(() => {
        if (active) computeTarget();
      })
      .catch(() => {});

    const travelTimer = setTimeout(() => {
      computeTarget();
      setBackdropVisible(false);
      setLogoCentered(false);
    }, 1850);

    const landTimer = setTimeout(() => {
      setLogoLanded(true);
      setIntroActive(false);
    }, 2650);

    return () => {
      active = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", computeTarget);
      window.removeEventListener("scroll", computeTarget);
      clearTimeout(travelTimer);
      clearTimeout(landTimer);
    };
  }, [skipIntro]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setDismissedSignOut(true);
    setJustRegistered(false);

    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError(t.invalidEmail);
      setLoading(false);
      return;
    }

    if (isSignUp) {
      const res = await registerStudent({ email: cleanEmail, password });
      if (res.error) {
        setError(res.error);
        setLoading(false);
        return;
      }

      setLoading(false);
      setPassword("");
      setIsSignUp(false);
      setJustRegistered(true);
      return;
    }

    const res = await loginStudent({ email: cleanEmail, password });

    if (res.error) {
      setError(res.error);
      setLoading(false);
      return;
    }

    if (res.user) {
      onAuthenticated(res.user);
    } else {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-[100dvh] w-full flex flex-col items-center justify-center px-4 sm:px-6 py-8 sm:py-10 bg-white text-[#1D1D1F] font-sans antialiased selection:bg-[#FFE54C] selection:text-[#1D1D1F] relative overflow-x-hidden"
      style={{ colorScheme: "light" }}
    >
      {/* 1. Preloader Backdrop */}
      <AnimatePresence>
        {backdropVisible && (
          <motion.div
            key="preloader-backdrop"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6, ease: "easeInOut" }}
            className="fixed inset-0 z-50 pointer-events-none select-none"
            style={{
              background:
                "radial-gradient(circle at 50% 50%, #FFFFFF 0%, #F6F7F9 55%, #E6E9EF 100%)",
            }}
          />
        )}
      </AnimatePresence>

      {/* 2. Shared RevoU Logo Preloader -> Glides to Brand Logo above Form */}
      {introActive && targetInfo && (
        <motion.div
          className="fixed z-[70] pointer-events-none select-none"
          style={{
            left: targetInfo.targetX - targetInfo.size / 2,
            top: targetInfo.targetY - targetInfo.size / 2,
            width: targetInfo.size,
            height: targetInfo.size,
            transformOrigin: "center center",
          }}
          initial={{
            x: targetInfo.deltaX,
            y: targetInfo.deltaY,
            scale: targetInfo.scale,
            opacity: 1,
          }}
          animate={
            logoCentered
              ? {
                  x: targetInfo.deltaX,
                  y: targetInfo.deltaY,
                  scale: targetInfo.scale,
                  opacity: 1,
                }
              : {
                  x: 0,
                  y: 0,
                  scale: 1,
                  opacity: 1,
                }
          }
          transition={{
            x: logoCentered
              ? { duration: 0 }
              : { type: "spring", stiffness: 145, damping: 21, mass: 0.8 },
            y: logoCentered
              ? { duration: 0 }
              : { type: "spring", stiffness: 125, damping: 20, mass: 0.85 },
            scale: logoCentered
              ? { duration: 0 }
              : { type: "spring", stiffness: 155, damping: 22, mass: 0.75 },
          }}
        >
          <div className="relative w-full h-full flex items-center justify-center">
            <motion.svg
              className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none z-10"
              viewBox="0 0 100 100"
              fill="none"
              animate={
                logoCentered
                  ? { opacity: 1, scale: 1 }
                  : { opacity: 0, scale: 1.14 }
              }
              transition={{ duration: 0.32, ease: "easeOut" }}
            >
              <defs>
                <linearGradient
                  id="revouStrokeGradient"
                  x1="100%"
                  y1="15%"
                  x2="0%"
                  y2="85%"
                >
                  <stop offset="0%" stopColor="#FFE853" stopOpacity="0.08" />
                  <stop offset="15%" stopColor="#FFE853" stopOpacity="0.35" />
                  <stop offset="40%" stopColor="#FFDE3C" stopOpacity="0.75" />
                  <stop offset="80%" stopColor="#FFDE3C" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#F5C400" stopOpacity="1" />
                </linearGradient>
              </defs>
              <motion.circle
                cx="50"
                cy="50"
                r="48"
                stroke="url(#revouStrokeGradient)"
                strokeWidth="1.8"
                strokeLinecap="round"
                fill="none"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{
                  pathLength: { duration: 1.0, ease: [0.4, 0, 0.2, 1] },
                  opacity: { duration: 0.2 },
                }}
                style={{
                  filter: "drop-shadow(0 0 4px rgba(255, 222, 60, 0.45))",
                }}
              />
            </motion.svg>

            <motion.div
              className="relative w-full h-full flex items-center justify-center pointer-events-none z-0 p-[2px]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.45, ease: "easeInOut" }}
            >
              <Image
                src="/logo/Logo_revou.png"
                alt="RevoU Logo"
                fill
                sizes="96px"
                className="object-contain"
                preload
              />
            </motion.div>
          </div>
        </motion.div>
      )}

      {/* Centered Full-White Auth Container */}
      <div className="w-full max-w-[400px] mx-auto space-y-6">
        {/* Centered Brand Logo & Title */}
        <div className="flex items-center justify-center">
          <div ref={logoRef} className="relative w-8 h-8 shrink-0 p-[2px]">
            <Image
              src="/logo/Logo_revou.png"
              alt="RevoU Logo"
              fill
              sizes="32px"
              className={`object-contain ${
                introActive ? "opacity-0" : "opacity-100"
              }`}
              preload
            />
          </div>
          <div className="overflow-hidden ml-2.5 py-1 flex items-center">
            <motion.span
              className="font-semibold text-[22px] tracking-tight text-[#1D1D1F] inline-block whitespace-nowrap"
              initial={skipIntro ? { opacity: 1, x: 0 } : { opacity: 0, x: -45 }}
              animate={
                logoLanded ? { opacity: 1, x: 0 } : { opacity: 0, x: -45 }
              }
              transition={{
                type: "spring",
                stiffness: 180,
                damping: 20,
                mass: 0.75,
              }}
            >
              Prompt Studio
            </motion.span>
          </div>
        </div>

        {/* Form Body — Staggered Up Entrance */}
        <motion.div
          className="space-y-6"
          variants={formContainerVariants}
          initial={skipIntro ? "visible" : "hidden"}
          animate={logoLanded ? "visible" : "hidden"}
        >
          {/* Segmented Tabs Switcher */}
          <motion.div
            variants={staggerUpVariants}
            className="flex p-1 bg-neutral-100 rounded-lg border border-neutral-200/60"
          >
            <button
              type="button"
              onClick={() => {
                setIsSignUp(false);
                setError("");
                setDismissedSignOut(true);
                setJustRegistered(false);
              }}
              className={`flex-1 py-2 text-xs sm:text-sm font-medium rounded-md transition-all cursor-pointer ${
                !isSignUp
                  ? "bg-white text-[#1D1D1F] shadow-xs"
                  : "text-neutral-500 hover:text-neutral-900"
              }`}
            >
              {t.signInTab}
            </button>
            <button
              type="button"
              onClick={() => {
                setIsSignUp(true);
                setError("");
                setDismissedSignOut(true);
                setJustRegistered(false);
              }}
              className={`flex-1 py-2 text-xs sm:text-sm font-medium rounded-md transition-all cursor-pointer ${
                isSignUp
                  ? "bg-white text-[#1D1D1F] shadow-xs"
                  : "text-neutral-500 hover:text-neutral-900"
              }`}
            >
              {t.registerTab}
            </button>
          </motion.div>

          {/* Header */}
          <motion.div
            variants={staggerUpVariants}
            className="space-y-1.5 text-center"
          >
            <h1 className="text-[25px] sm:text-[31px] font-semibold tracking-[-0.025em] text-[#1D1D1F] leading-tight">
              {isSignUp ? t.registerTitle : t.signInTitle}
            </h1>
            <p className="text-[14px] sm:text-[15px] text-neutral-500">
              {isSignUp ? t.registerSubtitle : t.signInSubtitle}
            </p>
          </motion.div>

          {/* Notifications */}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-3 rounded-[7px] bg-red-500/10 border border-red-500/20 text-xs sm:text-[13px] text-red-600"
            >
              {error}
            </motion.div>
          )}

          {justRegistered && !isSignUp && !error && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-3 rounded-[7px] bg-emerald-500/10 border border-emerald-500/20 text-xs sm:text-[13px] text-emerald-600 font-medium"
            >
              {t.accountCreatedBanner}
            </motion.div>
          )}

          {justSignedOut && !dismissedSignOut && !justRegistered && !isSignUp && !error && (
            <motion.div
              variants={staggerUpVariants}
              className="p-3 rounded-[7px] bg-emerald-500/10 border border-emerald-500/20 text-xs sm:text-[13px] text-emerald-600 font-medium"
            >
              {t.signedOutBanner}
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <motion.div variants={staggerUpVariants} className="space-y-1.5">
              <label className="text-[14.5px] font-medium text-[#1D1D1F]/85">
                {t.emailLabel}
              </label>
              <div className="relative">
                <input
                  type="email"
                  placeholder={t.emailPlaceholder}
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-12 pl-10 pr-3.5 rounded-[8px] border border-neutral-300 bg-white text-[15.5px] font-normal text-[#1D1D1F] placeholder:text-neutral-400 focus:outline-none focus:border-[#1D1D1F]/70 transition-colors shadow-2xs"
                />
                <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" />
              </div>
            </motion.div>

            <motion.div variants={staggerUpVariants} className="space-y-1.5">
              <label className="text-[14.5px] font-medium text-[#1D1D1F]/85">
                {t.passwordLabel}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-12 pl-10 pr-10 rounded-[8px] border border-neutral-300 bg-white text-[15.5px] font-normal text-[#1D1D1F] placeholder:text-neutral-400 focus:outline-none focus:border-[#1D1D1F]/70 transition-colors shadow-2xs"
                />
                <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-[#1D1D1F]/85 cursor-pointer p-0.5"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </motion.div>

            <motion.button
              variants={staggerUpVariants}
              type="submit"
              disabled={loading}
              className="w-full h-12 mt-2 rounded-[8px] bg-[#FFE54C] hover:bg-[#FFDE3C] active:bg-[#FCD526] text-[#1D1D1F] font-semibold text-[15.5px] border border-[#E5BC10] flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.99] shadow-xs disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#1D1D1F]" />
                  <span>{isSignUp ? t.creatingBtn : t.signingInBtn}</span>
                </>
              ) : (
                <span>{isSignUp ? t.registerBtn : t.signInBtn}</span>
              )}
            </motion.button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
