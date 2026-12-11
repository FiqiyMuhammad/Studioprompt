import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Language } from "@/lib/i18n";
import {
  buildAutoFilename,
  getResolvedAiTasks,
  getResolvedBlockers,
  getResolvedIndustry,
} from "@/lib/prompt-generator";
import type { OutputLanguageOption, StudentFormInput } from "@/types/prompt";

const SKILL_PATH = path.join(
  process.cwd(),
  "skills",
  "prompt-improver",
  "SKILL.md"
);

let cachedSkillMarkdown: string | null = null;

export interface ImprovePromptPayload {
  systemPrompt: string;
  userPrompt: string;
  resolvedLanguage: OutputLanguageOption;
  filename: string;
}

export interface GeneratePromptResult {
  markdown: string;
  filename: string;
  provider: "gemini" | "openai" | "anthropic";
}

/**
 * Resolves the effective output language for the generated Markdown prompt pack.
 */
export function resolvePromptOutputLanguage(
  input: StudentFormInput,
  uiLang: Language = "id"
): OutputLanguageOption {
  if (input.outputLanguage) {
    return input.outputLanguage;
  }
  return uiLang === "en" ? "English" : "Bahasa Indonesia";
}

function normalizeOptionalTools(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^(belum ada|tidak ada|ga ada|gak ada|none|n\/a|nil|-+)$/i.test(trimmed)) {
    return null;
  }
  return trimmed;
}

/**
 * Builds deterministic YAML frontmatter directly from verified form inputs so
 * metadata never drifts or suffers formatting errors.
 */
function buildDeterministicFrontmatter(
  input: StudentFormInput,
  resolvedLanguage: OutputLanguageOption,
  generatedDate: string
): string {
  const safe = (val: string) => val.replace(/"/g, '\\"').trim();
  const industry = getResolvedIndustry(input);
  const languageMode =
    resolvedLanguage === "Mixed" ? "Mixed (ID + EN)" : resolvedLanguage;

  const lines = [
    `---`,
    `role: "${safe(input.currentRole)}"`,
    `industry: "${safe(industry)}"`,
    ...(input.yearsOfExperience
      ? [`experience: "${safe(input.yearsOfExperience)}"`]
      : []),
    `ai_level: "${safe(input.aiExperienceLevel)}"`,
    `expected_outcome: "${safe(input.expectedOutcome)}"`,
    `language_mode: "${safe(languageMode)}"`,
    `generated_at: "${generatedDate}"`,
    `---`,
  ];
  return lines.join("\n");
}

/**
 * Loads the silent backend prompt-improver SKILL.md used to guide LLM generation.
 */
export async function loadImprovePromptSkill(): Promise<string> {
  if (process.env.NODE_ENV === "production" && cachedSkillMarkdown) {
    return cachedSkillMarkdown;
  }

  const rawSkill = await readFile(SKILL_PATH, "utf8");
  const trimmed = rawSkill.trim();
  if (process.env.NODE_ENV === "production") {
    cachedSkillMarkdown = trimmed;
  }
  return trimmed;
}

/**
 * Builds the system + user prompt payload so backend endpoints automatically
 * run the prompt-improver skill without exposing any toggle on the frontend.
 */
export async function buildImprovePromptMessages(
  input: StudentFormInput,
  uiLang: Language = "id"
): Promise<ImprovePromptPayload> {
  const systemPrompt = await loadImprovePromptSkill();
  const resolvedLanguage = resolvePromptOutputLanguage(input, uiLang);
  const resolvedIndustry = getResolvedIndustry(input);
  const generatedDate = new Date().toISOString().split("T")[0];

  const normalizedContext = {
    generatedAt: generatedDate,
    resolvedLanguage,
    background: {
      currentRole: input.currentRole.trim(),
      industry: resolvedIndustry,
      yearsOfExperience: input.yearsOfExperience || null,
    },
    goals: {
      mainGoal: input.mainGoal.trim(),
      successMeasure: input.successMeasure.trim() || null,
    },
    challenges: {
      biggestChallenge: input.biggestChallenge.trim(),
      blockers: getResolvedBlockers(input),
    },
    needs: {
      aiTasks: getResolvedAiTasks(input),
      workTools: normalizeOptionalTools(input.workTools),
    },
    expectedOutcomes: {
      expectedOutcome: input.expectedOutcome.trim(),
      outputLanguage: resolvedLanguage,
    },
    aiExperience: {
      aiExperienceLevel: input.aiExperienceLevel,
    },
  };

  const userPrompt = [
    `Follow the Locked Output Skeleton in SKILL.md strictly in "${resolvedLanguage}" (320-520 words, no YAML frontmatter, start with "# ").`,
    `Note: if writing in English or Mixed, localize all headings and instructions naturally into "${resolvedLanguage}". Do NOT solve the task here, NEVER allow the target AI to ask clarifying questions, and NEVER ask the target AI to generate another prompt/prompt template—the user must get a realistic workplace case + story walkthrough + usable tools + final working solution directly.`,
    ``,
    "```json",
    JSON.stringify(normalizedContext),
    "```",
  ].join("\n");

  return {
    systemPrompt,
    userPrompt,
    resolvedLanguage,
    filename: buildAutoFilename(input),
  };
}

function stripOuterMarkdownFence(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^```(?:markdown|md)?\s*\n([\s\S]*?)\n```$/i);
  return match ? match[1].trim() : trimmed;
}

/**
 * Enforces the locked 2-section Markdown contract:
 * 1. Removes any stray outer fences or LLM-invented frontmatter.
 * 2. Slices cleanly after the Section 2 Master Prompt closing fence so extra
 *    unwanted sections/chatter never leak through.
 * 3. Verifies structural validity and prepends deterministic YAML frontmatter.
 */
function enforceOutputContract(
  raw: string,
  input: StudentFormInput,
  resolvedLanguage: OutputLanguageOption
): string {
  let body = stripOuterMarkdownFence(raw);
  body = body.replace(/^---\s*\n[\s\S]*?\n---\s*\n+/, "").trim();

  const headingIdx = body.search(/^#\s+/m);
  if (headingIdx > 0) {
    body = body.slice(headingIdx).trim();
  }

  const lines = body.split("\n");
  let insideMasterFence = false;
  let passedSection2 = false;
  let closingFenceLine = -1;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (/^##\s*2\./.test(line)) {
      passedSection2 = true;
      continue;
    }
    if (passedSection2 && line.startsWith("```")) {
      if (!insideMasterFence) {
        insideMasterFence = true;
      } else {
        closingFenceLine = i;
        break;
      }
    }
  }

  if (closingFenceLine > 0) {
    body = lines.slice(0, closingFenceLine + 1).join("\n").trim();
  }

  if (!/^#\s+\S+/m.test(body) || closingFenceLine < 0) {
    throw new Error("Generated output deviated from the required Markdown structure.");
  }

  const generatedDate = new Date().toISOString().split("T")[0];
  const frontmatter = buildDeterministicFrontmatter(
    input,
    resolvedLanguage,
    generatedDate
  );

  return `${frontmatter}\n\n${body}`;
}

async function callGemini(systemPrompt: string, userPrompt: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey || "")}`;

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: "user", parts: [{ text: userPrompt }] }],
      generationConfig: { temperature: 0.2, maxOutputTokens: 1100 },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 240)}`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const text = data.candidates?.[0]?.content?.parts
    ?.map((p) => p.text ?? "")
    .join("")
    .trim();

  if (!text) {
    throw new Error("Gemini API returned empty content.");
  }
  return stripOuterMarkdownFence(text);
}

async function callOpenAiCompatible(
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY;
  const baseUrl = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(
    /\/+$/,
    ""
  );
  const isOpenRouter = baseUrl.includes("openrouter.ai");
  const model =
    process.env.OPENAI_MODEL ||
    (isOpenRouter ? "deepseek/deepseek-v4.1-flash" : "gpt-4o-mini");

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${apiKey}`,
  };
  if (isOpenRouter) {
    headers["X-Title"] = "RevoU Prompt Studio";
    headers["HTTP-Referer"] =
      process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  }

  const requestBody: Record<string, unknown> = {
    model,
    temperature: 0.2,
    max_tokens: 1100,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
  };

  if (isOpenRouter) {
    requestBody.reasoning = { enabled: false };
  }

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers,
    body: JSON.stringify(requestBody),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`OpenAI API error (${res.status}): ${errText.slice(0, 240)}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) {
    throw new Error("OpenAI API returned empty content.");
  }
  return stripOuterMarkdownFence(text);
}

async function callAnthropic(systemPrompt: string, userPrompt: string): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  const model = process.env.ANTHROPIC_MODEL || "claude-3-5-sonnet-latest";

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey || "",
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      max_tokens: 1100,
      temperature: 0.2,
      system: systemPrompt,
      messages: [{ role: "user", content: userPrompt }],
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Anthropic API error (${res.status}): ${errText.slice(0, 240)}`);
  }

  const data = (await res.json()) as {
    content?: Array<{ type?: string; text?: string }>;
  };
  const text = data.content
    ?.filter((b) => b.type === "text")
    .map((b) => b.text ?? "")
    .join("\n")
    .trim();

  if (!text) {
    throw new Error("Anthropic API returned empty content.");
  }
  return stripOuterMarkdownFence(text);
}

/**
 * Generates an improved Markdown (.md) prompt pack using the silent
 * prompt-improver SKILL.md rules and the configured LLM provider.
 */
export async function generateImprovedPrompt(
  input: StudentFormInput,
  uiLang: Language = "id"
): Promise<GeneratePromptResult> {
  const { systemPrompt, userPrompt, resolvedLanguage, filename } =
    await buildImprovePromptMessages(input, uiLang);

  const finalize = (rawMarkdown: string) =>
    enforceOutputContract(rawMarkdown, input, resolvedLanguage);

  if (process.env.GEMINI_API_KEY) {
    const raw = await callGemini(systemPrompt, userPrompt);
    return { markdown: finalize(raw), filename, provider: "gemini" };
  }

  if (process.env.OPENAI_API_KEY) {
    const raw = await callOpenAiCompatible(systemPrompt, userPrompt);
    return { markdown: finalize(raw), filename, provider: "openai" };
  }

  if (process.env.ANTHROPIC_API_KEY) {
    const raw = await callAnthropic(systemPrompt, userPrompt);
    return { markdown: finalize(raw), filename, provider: "anthropic" };
  }

  throw new Error(
    "AI prompt generator is not configured. Missing API key in server environment."
  );
}
