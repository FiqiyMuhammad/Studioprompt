"use client";

import React, { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Loader2, RotateCcw } from "lucide-react";
import {
  AiExperienceLevel,
  AiTaskOption,
  BlockerOption,
  IndustryOption,
  OutputLanguageOption,
  StudentFormInput,
  YearsExperienceOption,
} from "@/types/prompt";
import { Language, TRANSLATIONS } from "@/lib/i18n";
import {
  buildAutoFilename,
  downloadMarkdownFile,
  getOptionalFilledCount,
  getRequiredProgress,
  getResolvedIndustry,
  isAiTasksComplete,
} from "@/lib/prompt-generator";
import { PromptPreview } from "@/components/PromptPreview";
import { LauncherSelect } from "@/components/ui/LauncherSelect";
import { AutoGrowTextarea } from "@/components/ui/AutoGrowTextarea";

interface PromptWorkspaceProps {
  lang: Language;
  formData: StudentFormInput;
  onChangeForm: (next: StudentFormInput) => void;
  onReset: () => void;
}

const workspaceContainerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.085,
      delayChildren: 0.08,
    },
  },
};

const staggerSlideUpVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.52,
      ease: [0.16, 1, 0.3, 1] as const,
    },
  },
};

const INDUSTRIES: IndustryOption[] = [
  "Manufacturing",
  "Logistics",
  "Energy",
  "Retail",
  "Finance",
  "Education",
  "Government",
  "Healthcare",
  "Tech",
  "Other",
];

const YEARS_OPTIONS: YearsExperienceOption[] = ["<2", "2–5", "5–10", "10+"];

const BLOCKERS: BlockerOption[] = [
  "Not enough time",
  "Too much manual work",
  "Scattered data",
  "Unclear process",
  "Hard decisions",
  "Skills gap",
  "Team resistance",
  "Other",
];

const AI_TASKS: AiTaskOption[] = [
  "Writing & emails",
  "Reports & summaries",
  "Data analysis",
  "Research",
  "Planning & decisions",
  "Meeting notes",
  "SOPs & docs",
  "Presentations",
  "Automating repeat work",
  "Other",
];

const OUTPUT_LANGUAGES: OutputLanguageOption[] = [
  "Bahasa Indonesia",
  "English",
  "Mixed",
];

const AI_EXPERIENCE_LEVELS: AiExperienceLevel[] = [
  "Beginner",
  "Intermediate",
  "Advanced",
];

const inputClassName =
  "w-full h-12 px-4 rounded-[9px] border border-neutral-300 dark:border-neutral-800 bg-white dark:bg-[#141414] text-[15.5px] font-normal tracking-[-0.01em] text-[#1D1D1F] dark:text-[#F3F3F3] placeholder:text-neutral-400 focus:outline-none focus:border-[#1D1D1F]/70 dark:focus:border-neutral-500 transition-colors";

const textFieldClassName =
  "w-full px-4 py-[11px] rounded-[9px] border border-neutral-300 dark:border-neutral-800 bg-white dark:bg-[#141414] text-[15.5px] font-normal tracking-[-0.01em] leading-6 text-[#1D1D1F] dark:text-[#F3F3F3] placeholder:text-neutral-400 focus:outline-none focus:border-[#1D1D1F]/70 dark:focus:border-neutral-500 transition-colors";

function chipClass(active: boolean, disabled = false): string {
  if (active) {
    return "px-3.5 sm:px-4 py-2 rounded-full text-[13.5px] sm:text-[14px] font-medium tracking-[-0.01em] border border-[#E5BC10] bg-[#FFE54C] text-[#1D1D1F] transition-all cursor-pointer";
  }
  if (disabled) {
    return "px-3.5 sm:px-4 py-2 rounded-full text-[13.5px] sm:text-[14px] font-medium tracking-[-0.01em] border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-[#141414] text-neutral-400 dark:text-neutral-600 cursor-not-allowed";
  }
  return "px-3.5 sm:px-4 py-2 rounded-full text-[13.5px] sm:text-[14px] font-medium tracking-[-0.01em] border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#161616] text-[#1D1D1F]/80 dark:text-[#F3F3F3]/85 hover:border-neutral-400 hover:text-[#1D1D1F] dark:hover:border-neutral-600 dark:hover:text-[#F3F3F3] transition-all cursor-pointer";
}

export function PromptWorkspace({
  lang,
  formData,
  onChangeForm,
  onReset,
}: PromptWorkspaceProps) {
  const t = TRANSLATIONS[lang].workspace;
  const tPreview = TRANSLATIONS[lang].preview;
  const [showOptional, setShowOptional] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState("");
  const [generatedResult, setGeneratedResult] = useState<{
    snapshot: string;
    markdown: string;
  } | null>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  const currentSnapshot = JSON.stringify({ formData, lang });
  const hasFreshGenerated = generatedResult?.snapshot === currentSnapshot;
  const isOutdated = Boolean(generatedResult && !hasFreshGenerated);
  const markdown = generatedResult?.markdown ?? "";
  const filename = buildAutoFilename(formData);
  const requiredProgress = getRequiredProgress(formData);
  const optionalCount = getOptionalFilledCount(formData);

  const missingFields = (
    [
      !formData.currentRole.trim() ? t.missingLabels.currentRole : null,
      !getResolvedIndustry(formData) ? t.missingLabels.industry : null,
      !formData.mainGoal.trim() ? t.missingLabels.mainGoal : null,
      !formData.biggestChallenge.trim() ? t.missingLabels.biggestChallenge : null,
      !isAiTasksComplete(formData) ? t.missingLabels.aiTasks : null,
      !formData.expectedOutcome.trim() ? t.missingLabels.expectedOutcome : null,
      !formData.aiExperienceLevel ? t.missingLabels.aiExperienceLevel : null,
    ] as (string | null)[]
  ).filter((item): item is string => item !== null);

  const requestPromptGeneration = async (): Promise<string | null> => {
    setIsGenerating(true);
    setGenerateError("");
    try {
      const res = await fetch("/api/prompts/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ formData, lang }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        markdown?: string;
        error?: string;
      };

      if (!res.ok || !data.markdown) {
        setGenerateError(data.error || tPreview.generateError);
        return null;
      }

      setGeneratedResult({
        snapshot: currentSnapshot,
        markdown: data.markdown,
      });
      return data.markdown;
    } catch {
      setGenerateError(tPreview.generateError);
      return null;
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerate = async () => {
    if (!requiredProgress.isComplete || isGenerating) return;
    previewRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    await requestPromptGeneration();
  };

  const handleDownload = async () => {
    if (!requiredProgress.isComplete || isGenerating) return;
    if (hasFreshGenerated && generatedResult) {
      downloadMarkdownFile(filename, generatedResult.markdown);
      return;
    }
    const generated = await requestPromptGeneration();
    if (generated) {
      downloadMarkdownFile(filename, generated);
    }
  };

  const handleReset = () => {
    setGeneratedResult(null);
    setGenerateError("");
    onReset();
  };

  const updateField = <K extends keyof StudentFormInput>(
    key: K,
    value: StudentFormInput[K]
  ) => {
    onChangeForm({ ...formData, [key]: value });
  };

  const toggleAiTask = (task: AiTaskOption) => {
    const exists = formData.aiTasks.includes(task);
    if (exists) {
      updateField(
        "aiTasks",
        formData.aiTasks.filter((item) => item !== task)
      );
      return;
    }
    if (formData.aiTasks.length >= 3) return;
    updateField("aiTasks", [...formData.aiTasks, task]);
  };

  const toggleBlocker = (item: BlockerOption) => {
    const exists = formData.blockers.includes(item);
    const next = exists
      ? formData.blockers.filter((v) => v !== item)
      : [...formData.blockers, item];
    updateField("blockers", next);
  };

  return (
    <motion.main
      variants={workspaceContainerVariants}
      initial="hidden"
      animate="visible"
      className="flex-1 w-full max-w-[900px] mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6 sm:space-y-8"
    >
      {/* Header */}
      <motion.div
        variants={staggerSlideUpVariants}
        className="flex flex-col sm:flex-row sm:items-end justify-between gap-3.5 sm:gap-4 pb-4 sm:pb-5 border-b border-neutral-200/70 dark:border-neutral-800/70"
      >
        <div className="space-y-2 sm:space-y-3">
          <h1 className="text-[28px] sm:text-[36px] lg:text-[42px] font-semibold tracking-[-0.028em] text-[#1D1D1F] dark:text-transparent dark:bg-clip-text dark:bg-gradient-to-b dark:from-white dark:via-neutral-200 dark:to-neutral-400/90 leading-[1.15]">
            {t.title}
          </h1>
          <p className="text-[14.5px] sm:text-[16px] lg:text-[17px] font-linear-body text-neutral-500 dark:text-neutral-400 max-w-xl leading-relaxed">
            {t.subtitlePrefix}{" "}
            <code className="font-mono text-[13px] sm:text-[14px] px-1.5 py-0.5 rounded bg-neutral-200/70 dark:bg-neutral-800 text-[#1D1D1F] dark:text-neutral-100">
              .md
            </code>
            .
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleReset}
            className="h-9 sm:h-9.5 px-3.5 sm:px-4 rounded-[8px] border border-neutral-300/90 dark:border-neutral-800 bg-white dark:bg-[#121212] hover:bg-neutral-50 dark:hover:bg-[#1a1a1a] text-neutral-600 dark:text-neutral-400 hover:text-[#1D1D1F] dark:hover:text-white text-[13.5px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t.reset}</span>
          </button>
        </div>
      </motion.div>

      {/* Single-Column Stacked Layout: Form Above + Prompt Result Below */}
      <div className="space-y-6 sm:space-y-8">
        {/* Top: 6-Section Form */}
        <motion.section
          variants={staggerSlideUpVariants}
          className="border border-neutral-200/90 dark:border-neutral-800 rounded-[12px] bg-white dark:bg-[#121212] text-[#1D1D1F] dark:text-[#F3F3F3] p-4 sm:p-6 lg:p-8 space-y-7 sm:space-y-9 shadow-2xs transition-colors"
        >
          {/* 1. Background */}
          <div className="space-y-4">
            <h2 className="font-linear-heading text-[19px] sm:text-[21px] text-[#1D1D1F] dark:text-[#F3F3F3] border-b border-neutral-100 dark:border-neutral-800/80 pb-2.5">
              {t.sections.background}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-3">
                <label className="block text-[15px] font-medium tracking-[-0.01em] text-[#1D1D1F] dark:text-[#F3F3F3]">
                  {t.fields.currentRole}
                </label>
                <input
                  type="text"
                  value={formData.currentRole}
                  onChange={(e) => updateField("currentRole", e.target.value)}
                  placeholder={t.fields.currentRolePlaceholder}
                  className={inputClassName}
                />
              </div>

              <div className="space-y-3">
                <label className="block text-[15px] font-medium tracking-[-0.01em] text-[#1D1D1F] dark:text-[#F3F3F3]">
                  {t.fields.industry}
                </label>
                <LauncherSelect
                  value={formData.industry}
                  onChange={(val) =>
                    updateField("industry", val as IndustryOption | "")
                  }
                  placeholder={t.fields.industryPlaceholder}
                  options={INDUSTRIES.map((ind) => ({
                    value: ind,
                    label: t.options.industries[ind],
                  }))}
                />
              </div>
            </div>

            {formData.industry === "Other" && (
              <input
                type="text"
                value={formData.industryOther}
                onChange={(e) => updateField("industryOther", e.target.value)}
                placeholder={t.fields.industryOtherPlaceholder}
                className={inputClassName}
              />
            )}
          </div>

          {/* 2. Goals */}
          <div className="space-y-4">
            <h2 className="font-linear-heading text-[19px] sm:text-[21px] text-[#1D1D1F] dark:text-[#F3F3F3] border-b border-neutral-100 dark:border-neutral-800/80 pb-2.5">
              {t.sections.goals}
            </h2>

            <div className="space-y-3">
              <label className="block text-[15px] font-medium tracking-[-0.01em] text-[#1D1D1F] dark:text-[#F3F3F3]">
                {t.fields.mainGoal}
              </label>
              <AutoGrowTextarea
                minRows={1}
                maxRows={4}
                value={formData.mainGoal}
                onChange={(e) => updateField("mainGoal", e.target.value)}
                placeholder={t.fields.mainGoalPlaceholder}
                className={textFieldClassName}
              />
            </div>
          </div>

          {/* 3. Challenges */}
          <div className="space-y-4">
            <h2 className="font-linear-heading text-[19px] sm:text-[21px] text-[#1D1D1F] dark:text-[#F3F3F3] border-b border-neutral-100 dark:border-neutral-800/80 pb-2.5">
              {t.sections.challenges}
            </h2>

            <div className="space-y-3">
              <label className="block text-[15px] font-medium tracking-[-0.01em] text-[#1D1D1F] dark:text-[#F3F3F3]">
                {t.fields.biggestChallenge}
              </label>
              <AutoGrowTextarea
                minRows={3}
                maxRows={4}
                value={formData.biggestChallenge}
                onChange={(e) =>
                  updateField("biggestChallenge", e.target.value)
                }
                placeholder={t.fields.biggestChallengePlaceholder}
                className={textFieldClassName}
              />
            </div>
          </div>

          {/* 4. Needs */}
          <div className="space-y-4">
            <h2 className="font-linear-heading text-[19px] sm:text-[21px] text-[#1D1D1F] dark:text-[#F3F3F3] border-b border-neutral-100 dark:border-neutral-800/80 pb-2.5">
              {t.sections.needs}
            </h2>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-[15px] font-medium tracking-[-0.01em] text-[#1D1D1F] dark:text-[#F3F3F3]">
                  {t.fields.aiTasks}
                </label>
                <span className="text-xs font-mono text-neutral-400 tabular-nums">
                  {formData.aiTasks.length}/3
                </span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {AI_TASKS.map((task) => {
                  const active = formData.aiTasks.includes(task);
                  const limitReached = !active && formData.aiTasks.length >= 3;
                  return (
                    <button
                      key={task}
                      type="button"
                      disabled={limitReached}
                      onClick={() => toggleAiTask(task)}
                      className={chipClass(active, limitReached)}
                    >
                      {t.options.aiTasks[task]}
                    </button>
                  );
                })}
              </div>
              {formData.aiTasks.includes("Other") && (
                <AutoGrowTextarea
                  minRows={1}
                  maxRows={3}
                  value={formData.aiTasksOther}
                  onChange={(e) => updateField("aiTasksOther", e.target.value)}
                  placeholder={t.fields.aiTasksOtherPlaceholder}
                  className={textFieldClassName}
                />
              )}
            </div>
          </div>

          {/* 5. Expected outcomes */}
          <div className="space-y-4">
            <h2 className="font-linear-heading text-[19px] sm:text-[21px] text-[#1D1D1F] dark:text-[#F3F3F3] border-b border-neutral-100 dark:border-neutral-800/80 pb-2.5">
              {t.sections.outcomes}
            </h2>

            <div className="space-y-3">
              <label className="block text-[15px] font-medium tracking-[-0.01em] text-[#1D1D1F] dark:text-[#F3F3F3]">
                {t.fields.expectedOutcome}
              </label>
              <AutoGrowTextarea
                minRows={1}
                maxRows={4}
                value={formData.expectedOutcome}
                onChange={(e) => updateField("expectedOutcome", e.target.value)}
                placeholder={t.fields.expectedOutcomePlaceholder}
                className={textFieldClassName}
              />
            </div>
          </div>

          {/* 6. AI experience */}
          <div className="space-y-4">
            <h2 className="font-linear-heading text-[19px] sm:text-[21px] text-[#1D1D1F] dark:text-[#F3F3F3] border-b border-neutral-100 dark:border-neutral-800/80 pb-2.5">
              {t.sections.aiExperience}
            </h2>

            <div className="space-y-2.5">
              <label className="block text-[15px] font-medium tracking-[-0.01em] text-[#1D1D1F] dark:text-[#F3F3F3]">
                {t.fields.aiExperienceLevel}
              </label>
              <div className="grid grid-cols-1 gap-3">
                {AI_EXPERIENCE_LEVELS.map((level) => {
                  const active = formData.aiExperienceLevel === level;
                  return (
                    <button
                      key={level}
                      type="button"
                      onClick={() => updateField("aiExperienceLevel", level)}
                      className={`w-full text-left px-4 py-3 sm:px-4.5 sm:py-3.5 rounded-[10px] border transition-all cursor-pointer ${active
                        ? "border-[#E5BC10] bg-[#FFE54C]/25 dark:bg-[#FFE54C]/15 text-[#1D1D1F] dark:text-[#F3F3F3]"
                        : "border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-[#161616] text-neutral-700 dark:text-neutral-300 hover:border-neutral-400 dark:hover:border-neutral-600"
                        }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[15.5px] font-semibold tracking-[-0.015em] text-[#1D1D1F] dark:text-[#F3F3F3]">
                          {level}
                        </span>
                        <span
                          className={`w-2.5 h-2.5 rounded-full ${active
                            ? "bg-[#E5BC10]"
                            : "bg-neutral-300 dark:bg-neutral-700"
                            }`}
                        />
                      </div>
                      <p className="mt-1 text-[14px] font-linear-body text-neutral-600 dark:text-[#F3F3F3]/70 leading-relaxed">
                        {t.options.aiExperienceDefs[level]}
                      </p>
                    </button>
                  );
                })}
              </div>
              {formData.aiTasks.includes("Other") && (
                <AutoGrowTextarea
                  minRows={1}
                  maxRows={3}
                  value={formData.aiTasksOther}
                  onChange={(e) => updateField("aiTasksOther", e.target.value)}
                  placeholder={t.fields.aiTasksOtherPlaceholder}
                  className={textFieldClassName}
                />
              )}
            </div>
          </div>

          {/* Collapsible Optional Fields */}
          <div className="pt-4 border-t border-neutral-200/80 dark:border-neutral-800">
            <button
              type="button"
              onClick={() => setShowOptional((prev) => !prev)}
              className="w-full flex items-center justify-between gap-3 py-2 text-left text-[14px] sm:text-[15px] font-medium tracking-[-0.01em] text-[#1D1D1F]/80 dark:text-[#F3F3F3]/85 hover:text-[#1D1D1F] dark:hover:text-[#F3F3F3] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2 min-w-0">
                <span className="underline underline-offset-4 decoration-neutral-300 dark:decoration-neutral-700 leading-snug">
                  {showOptional
                    ? t.optionalToggleClose
                    : t.optionalToggleOpen}
                </span>
                {optionalCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-[#FFE54C]/50 dark:bg-[#FFE54C]/20 text-neutral-950 dark:text-[#FFE54C] shrink-0">
                    {optionalCount}
                  </span>
                )}
              </span>
              <ChevronDown
                className={`w-4 h-4 text-neutral-400 shrink-0 transition-transform duration-200 ${showOptional ? "rotate-180" : "rotate-0"
                  }`}
              />
            </button>

            <AnimatePresence initial={false}>
              {showOptional && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25, ease: "easeInOut" }}
                  className="overflow-hidden"
                >
                  <div className="pt-5 space-y-6">
                    <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
                      {t.sections.optionalTitle}
                    </p>

                    {/* Optional: Background */}
                    <div className="space-y-3">
                      <label className="block text-[15px] font-medium tracking-[-0.01em] text-[#1D1D1F] dark:text-[#F3F3F3]">
                        {t.fields.yearsOfExperience}
                      </label>
                      <div className="flex flex-wrap gap-2.5">
                        {YEARS_OPTIONS.map((yr) => (
                          <button
                            key={yr}
                            type="button"
                            onClick={() =>
                              updateField(
                                "yearsOfExperience",
                                formData.yearsOfExperience === yr ? "" : yr
                              )
                            }
                            className={chipClass(
                              formData.yearsOfExperience === yr
                            )}
                          >
                            {t.options.yearsOfExperience[yr]}
                          </button>
                        ))}
                      </div>
                      {formData.blockers.includes("Other") && (
                        <AutoGrowTextarea
                          minRows={1}
                          maxRows={3}
                          value={formData.blockersOther}
                          onChange={(e) =>
                            updateField("blockersOther", e.target.value)
                          }
                          placeholder={t.fields.blockersOtherPlaceholder}
                          className={textFieldClassName}
                        />
                      )}
                    </div>

                    {/* Optional: Goals */}
                    <div className="space-y-1.5">
                      <label className="block text-[15px] font-medium tracking-[-0.01em] text-[#1D1D1F] dark:text-[#F3F3F3]">
                        {t.fields.successMeasure}
                      </label>
                      <AutoGrowTextarea
                        minRows={1}
                        maxRows={4}
                        value={formData.successMeasure}
                        onChange={(e) =>
                          updateField("successMeasure", e.target.value)
                        }
                        placeholder={t.fields.successMeasurePlaceholder}
                        className={textFieldClassName}
                      />
                    </div>

                    {/* Optional: Challenges */}
                    <div className="space-y-3">
                      <label className="block text-[15px] font-medium tracking-[-0.01em] text-[#1D1D1F] dark:text-[#F3F3F3]">
                        {t.fields.blockers}
                      </label>
                      <div className="flex flex-wrap gap-2.5">
                        {BLOCKERS.map((blocker) => (
                          <button
                            key={blocker}
                            type="button"
                            onClick={() => toggleBlocker(blocker)}
                            className={chipClass(
                              formData.blockers.includes(blocker)
                            )}
                          >
                            {t.options.blockers[blocker]}
                          </button>
                        ))}
                      </div>
                      {formData.blockers.includes("Other") && (
                        <AutoGrowTextarea
                          minRows={1}
                          maxRows={3}
                          value={formData.blockersOther}
                          onChange={(e) =>
                            updateField("blockersOther", e.target.value)
                          }
                          placeholder={t.fields.blockersOtherPlaceholder}
                          className={textFieldClassName}
                        />
                      )}
                    </div>

                    {/* Optional: Needs */}
                    <div className="space-y-3">
                      <label className="block text-[15px] font-medium tracking-[-0.01em] text-[#1D1D1F] dark:text-[#F3F3F3]">
                        {t.fields.workTools}
                      </label>
                      <AutoGrowTextarea
                        minRows={1}
                        maxRows={4}
                        value={formData.workTools}
                        onChange={(e) =>
                          updateField("workTools", e.target.value)
                        }
                        placeholder={t.fields.workToolsPlaceholder}
                        className={textFieldClassName}
                      />
                    </div>

                    {/* Optional: Outcomes */}
                    <div className="space-y-1.5">
                      <label className="block text-[15px] font-medium tracking-[-0.01em] text-[#1D1D1F] dark:text-[#F3F3F3]">
                        {t.fields.outputLanguage}
                      </label>
                      <LauncherSelect
                        value={formData.outputLanguage}
                        onChange={(val) =>
                          updateField(
                            "outputLanguage",
                            val as OutputLanguageOption | ""
                          )
                        }
                        placeholder={t.fields.outputLanguagePlaceholder}
                        options={OUTPUT_LANGUAGES}
                      />
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Primary Form Action: Generate Prompt */}
          <div className="pt-5 border-t border-neutral-200/80 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
            <div className="text-[13px] sm:text-[13.5px] text-neutral-500 dark:text-neutral-400 leading-snug">
              <span className="font-mono tabular-nums font-medium text-[#1D1D1F] dark:text-[#F3F3F3]">
                {requiredProgress.completed}/{requiredProgress.total}
              </span>
              {" · "}
              {requiredProgress.isComplete ? (
                <span>{t.requiredProgressReady}</span>
              ) : (
                <span>
                  {t.missingFieldsPrefix}{" "}
                  <span className="text-[#1D1D1F] dark:text-[#F3F3F3] font-medium">
                    {missingFields.join(", ")}
                  </span>
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleGenerate}
              disabled={!requiredProgress.isComplete || isGenerating}
              title={!requiredProgress.isComplete ? t.requiredHint : undefined}
              className="h-11 w-full sm:w-auto px-6 rounded-[8px] bg-[#FFE54C] hover:bg-[#FFDE3C] active:bg-[#FCD526] disabled:opacity-45 disabled:cursor-not-allowed text-[#1D1D1F] font-semibold text-[14.5px] border border-[#E5BC10] flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer transition-all active:scale-[0.99] shadow-xs shrink-0"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>{tPreview.generating}</span>
                </>
              ) : (
                <span>{tPreview.generate}</span>
              )}
            </button>
          </div>
        </motion.section>

        {/* Bottom: AI-Generated Markdown Preview */}
        <motion.div ref={previewRef} variants={staggerSlideUpVariants}>
          <PromptPreview
            lang={lang}
            filename={filename}
            markdown={markdown}
            canExport={requiredProgress.isComplete}
            isOutdated={isOutdated}
            isGenerating={isGenerating}
            generateError={generateError}
            onDownload={handleDownload}
          />
        </motion.div>
      </div>
    </motion.main>
  );
}
