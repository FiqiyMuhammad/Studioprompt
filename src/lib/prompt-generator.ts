import { StudentFormInput } from "@/types/prompt";

function slugPart(raw: string, maxWords = 4): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, maxWords)
    .join("-");
}

export function buildAutoFilename(input: StudentFormInput): string {
  const roleSlug = slugPart(input.currentRole, 3);
  const goalSlug = slugPart(input.mainGoal, 4);

  if (roleSlug && goalSlug) {
    return `prompt-${roleSlug}-${goalSlug}.md`;
  }
  if (roleSlug) {
    return `prompt-${roleSlug}.md`;
  }
  if (goalSlug) {
    return `prompt-${goalSlug}.md`;
  }
  return "student-prompt.md";
}

export function getResolvedIndustry(input: StudentFormInput): string {
  if (input.industry === "Other") {
    return input.industryOther.trim();
  }
  return input.industry;
}

function resolveListWithOther(items: string[], customText: string): string[] {
  const custom = customText.trim();
  return items
    .map((item) => (item === "Other" ? custom : item))
    .filter((item) => item.length > 0);
}

export function getResolvedAiTasks(input: StudentFormInput): string[] {
  return resolveListWithOther(input.aiTasks, input.aiTasksOther ?? "");
}

export function getResolvedBlockers(input: StudentFormInput): string[] {
  return resolveListWithOther(input.blockers, input.blockersOther ?? "");
}

export function isAiTasksComplete(input: StudentFormInput): boolean {
  const resolved = getResolvedAiTasks(input);
  return (
    resolved.length > 0 &&
    (!input.aiTasks.includes("Other") ||
      (input.aiTasksOther ?? "").trim().length > 0)
  );
}

export function getRequiredProgress(input: StudentFormInput): {
  completed: number;
  total: number;
  isComplete: boolean;
} {
  const industryValue = getResolvedIndustry(input);
  const checks = [
    input.currentRole.trim().length > 0,
    industryValue.length > 0,
    input.mainGoal.trim().length > 0,
    input.biggestChallenge.trim().length > 0,
    isAiTasksComplete(input),
    input.expectedOutcome.trim().length > 0,
    input.aiExperienceLevel.length > 0,
  ];
  const completed = checks.filter(Boolean).length;
  return {
    completed,
    total: checks.length,
    isComplete: completed === checks.length,
  };
}

export function getOptionalFilledCount(input: StudentFormInput): number {
  const checks = [
    input.yearsOfExperience !== "",
    input.successMeasure.trim().length > 0,
    getResolvedBlockers(input).length > 0,
    input.workTools.trim().length > 0,
    input.outputLanguage !== "",
  ];
  return checks.filter(Boolean).length;
}

export function downloadMarkdownFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename.endsWith(".md") ? filename : `${filename}.md`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
