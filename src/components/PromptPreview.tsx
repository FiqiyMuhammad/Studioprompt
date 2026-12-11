"use client";

import React, { useState } from "react";
import { Check, Copy, Download, Loader2 } from "lucide-react";
import { Language, TRANSLATIONS } from "@/lib/i18n";

interface PromptPreviewProps {
  lang: Language;
  filename: string;
  markdown: string;
  canExport: boolean;
  isOutdated?: boolean;
  isGenerating?: boolean;
  generateError?: string;
  onDownload: () => void;
}

function renderInlineBold(text: string): React.ReactNode {
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong
          key={idx}
          className="font-semibold text-[#1D1D1F] dark:text-[#F3F3F3]"
        >
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function renderFormattedLine(line: string, index: number) {
  if (line.startsWith("# ")) {
    return (
      <h1
        key={index}
        className="font-linear-heading text-[23px] text-[#1D1D1F] dark:text-[#F3F3F3]"
      >
        {line.slice(2)}
      </h1>
    );
  }
  if (line.startsWith("## ")) {
    return (
      <h2
        key={index}
        className="font-linear-heading text-[17px] text-[#1D1D1F] dark:text-[#F3F3F3] mt-5 mb-1.5"
      >
        {line.slice(3)}
      </h2>
    );
  }
  if (line.startsWith("### ")) {
    return (
      <h3
        key={index}
        className="font-linear-heading text-[15.5px] text-[#1D1D1F] dark:text-[#F3F3F3] mt-4 mb-1"
      >
        {line.slice(4)}
      </h3>
    );
  }
  if (line.startsWith("- ")) {
    const content = line.slice(2);
    const boldMatch = content.match(/^\*\*(.+?)\*\*\s*(.*)$/);
    return (
      <li
        key={index}
        className="ml-4 list-disc text-[15.5px] leading-relaxed text-[#1D1D1F]/80 dark:text-[#F3F3F3]/80 my-1"
      >
        {boldMatch ? (
          <>
            <span className="font-semibold text-[#1D1D1F] dark:text-[#F3F3F3]">
              {boldMatch[1]}
            </span>{" "}
            <span>{renderInlineBold(boldMatch[2])}</span>
          </>
        ) : (
          renderInlineBold(content)
        )}
      </li>
    );
  }
  if (line.startsWith("> ")) {
    return (
      <blockquote key={index}>
        {renderInlineBold(line.slice(2))}
      </blockquote>
    );
  }
  if (line.trim() === "---") {
    return (
      <hr
        key={index}
        className="my-4 border-t border-neutral-200 dark:border-neutral-800"
      />
    );
  }
  if (line.trim() === "") {
    return <div key={index} className="h-1" />;
  }
  return (
    <p
      key={index}
      className="text-[15.5px] leading-relaxed text-[#1D1D1F]/80 dark:text-[#F3F3F3]/80"
    >
      {renderInlineBold(line)}
    </p>
  );
}

function renderFormattedBody(lines: string[]): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let inCodeFence = false;
  let codeLines: string[] = [];

  lines.forEach((line, idx) => {
    if (line.trim().startsWith("```")) {
      if (!inCodeFence) {
        inCodeFence = true;
        codeLines = [];
      } else {
        nodes.push(
          <pre
            key={`code-${idx}`}
            className="my-2.5 p-3 sm:p-3.5 rounded-[8px] border border-neutral-200/80 dark:border-neutral-800 bg-[#faf9f6] dark:bg-[#19191b] font-mono text-[12.5px] sm:text-[13px] leading-relaxed text-[#1D1D1F] dark:text-[#F3F3F3] whitespace-pre-wrap break-words overflow-x-auto max-w-full"
          >
            {codeLines.join("\n")}
          </pre>
        );
        inCodeFence = false;
        codeLines = [];
      }
      return;
    }

    if (inCodeFence) {
      codeLines.push(line);
      return;
    }

    nodes.push(renderFormattedLine(line, idx));
  });

  if (inCodeFence && codeLines.length > 0) {
    nodes.push(
      <pre
        key="code-trailing"
        className="my-2.5 p-3 sm:p-3.5 rounded-[8px] border border-neutral-200/80 dark:border-neutral-800 bg-[#faf9f6] dark:bg-[#19191b] font-mono text-[12.5px] sm:text-[13px] leading-relaxed text-[#1D1D1F] dark:text-[#F3F3F3] whitespace-pre-wrap break-words overflow-x-auto max-w-full"
      >
        {codeLines.join("\n")}
      </pre>
    );
  }

  return nodes;
}

export function PromptPreview({
  lang,
  filename,
  markdown,
  canExport,
  isOutdated = false,
  isGenerating = false,
  generateError = "",
  onDownload,
}: PromptPreviewProps) {
  const t = TRANSLATIONS[lang].preview;
  const [viewMode, setViewMode] = useState<"rendered" | "raw">("rendered");
  const [copied, setCopied] = useState(false);

  const hasContent = markdown.trim().length > 0;

  const handleCopy = async () => {
    if (!hasContent) return;
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore if clipboard blocked
    }
  };

  const lines = markdown.split("\n");
  let bodyLines = lines;
  if (lines[0] === "---") {
    const endIdx = lines.indexOf("---", 1);
    if (endIdx > 0) {
      bodyLines = lines.slice(endIdx + 1);
    }
  }

  return (
    <section className="border border-neutral-200/90 dark:border-neutral-800 rounded-[12px] bg-white dark:bg-[#121212] flex flex-col overflow-hidden shadow-2xs transition-colors">
      {/* Header */}
      <div className="px-4 sm:px-6 py-3 sm:py-3.5 border-b border-neutral-200/80 dark:border-neutral-800 flex items-center justify-between gap-2.5 sm:gap-3 bg-[#faf9f6] dark:bg-[#161616]">
        <span className="font-mono text-[12.5px] sm:text-[13px] text-neutral-500 dark:text-neutral-400 truncate min-w-0 flex-1">
          {filename}
        </span>

        <div className="flex p-0.5 bg-neutral-200/70 dark:bg-[#222222] rounded-lg text-[12.5px] sm:text-[13px] shrink-0">
          <button
            type="button"
            disabled={!hasContent || isGenerating}
            onClick={() => setViewMode("rendered")}
            className={`px-2.5 py-1 rounded-md font-medium transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
              viewMode === "rendered"
                ? "bg-white dark:bg-[#303030] text-[#1D1D1F] dark:text-[#F3F3F3] shadow-xs"
                : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
            }`}
          >
            {t.previewTab}
          </button>
          <button
            type="button"
            disabled={!hasContent || isGenerating}
            onClick={() => setViewMode("raw")}
            className={`px-2.5 py-1 rounded-md font-medium transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
              viewMode === "raw"
                ? "bg-white dark:bg-[#303030] text-[#1D1D1F] dark:text-[#F3F3F3] shadow-xs"
                : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
            }`}
          >
            {t.rawTab}
          </button>
        </div>
      </div>

      {/* Scrollable Body (compact when empty, fixed scroll height when populated) */}
      <div
        className={`${
          hasContent ? "h-[300px] sm:h-[360px] lg:h-[380px]" : "min-h-[180px] sm:h-[210px]"
        } overflow-y-auto p-4 sm:p-6 lg:p-7 bg-white dark:bg-[#121212] clean-scrollbar transition-[height] duration-300`}
      >
        {isGenerating ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4">
            <Loader2 className="w-5 h-5 animate-spin text-neutral-400 dark:text-neutral-500 mb-3" />
            <p className="text-[15.5px] font-medium tracking-[-0.015em] text-[#1D1D1F] dark:text-[#F3F3F3]">
              {t.generatingTitle}
            </p>
            <p className="mt-1 text-[13.5px] text-neutral-500 dark:text-neutral-400 max-w-md leading-relaxed">
              {t.generatingSubtitle}
            </p>
          </div>
        ) : !hasContent ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4">
            <p className="text-[15.5px] font-medium tracking-[-0.015em] text-[#1D1D1F] dark:text-[#F3F3F3]">
              {t.emptyTitle}
            </p>
            <p className="mt-1.5 text-[13.5px] text-neutral-500 dark:text-neutral-400 max-w-md leading-relaxed">
              {canExport ? t.emptyDescReady : t.emptyDescIncomplete}
            </p>
          </div>
        ) : viewMode === "rendered" ? (
          <div className="markdown-body space-y-0.5">
            {renderFormattedBody(bodyLines)}
          </div>
        ) : (
          <pre className="font-mono text-[13px] leading-relaxed text-[#1D1D1F] dark:text-[#F3F3F3] whitespace-pre-wrap break-words">
            {markdown}
          </pre>
        )}
      </div>

      {isOutdated && hasContent && !isGenerating && (
        <div className="px-4 sm:px-6 py-2 border-t border-amber-500/20 bg-amber-500/10 text-[12.5px] text-amber-700 dark:text-amber-300">
          {t.outdatedHint}
        </div>
      )}

      {generateError && (
        <div className="px-4 sm:px-6 py-2 border-t border-red-500/20 bg-red-500/10 text-[12.5px] text-red-600 dark:text-red-400">
          {generateError}
        </div>
      )}

      {/* Footer */}
      <div className="px-4 sm:px-6 py-3.5 border-t border-neutral-200/80 dark:border-neutral-800 bg-[#faf9f6] dark:bg-[#161616] flex items-center justify-between gap-2.5 sm:gap-3">
        <button
          type="button"
          disabled={!hasContent || isGenerating}
          onClick={handleCopy}
          className="h-10 px-4 rounded-[8px] border border-neutral-300/90 dark:border-neutral-700 bg-white dark:bg-[#1c1c1c] hover:bg-neutral-50 dark:hover:bg-[#242424] disabled:opacity-45 disabled:cursor-not-allowed text-[#1D1D1F] dark:text-[#F3F3F3] text-[13.5px] sm:text-[14px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>{t.copied}</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-400" />
              <span>{t.copy}</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onDownload}
          disabled={!canExport || isGenerating}
          title={
            !canExport ? TRANSLATIONS[lang].workspace.requiredHint : undefined
          }
          className="h-10 px-4 sm:px-5 rounded-[8px] bg-[#FFE54C] hover:bg-[#FFDE3C] active:bg-[#FCD526] disabled:opacity-45 disabled:cursor-not-allowed text-[#1D1D1F] font-semibold text-[13.5px] sm:text-[14px] border border-[#E5BC10] flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-all active:scale-[0.99] shadow-xs"
        >
          {isGenerating ? (
            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
          ) : (
            <Download className="w-4 h-4 shrink-0" />
          )}
          <span>{t.download}</span>
        </button>
      </div>
    </section>
  );
}
