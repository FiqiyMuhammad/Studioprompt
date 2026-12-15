import type { Language } from "@/lib/i18n";
import {
  buildAutoFilename,
  getResolvedAiTasks,
  getResolvedBlockers,
  getResolvedIndustry,
} from "@/lib/prompt-generator";
import type {
  AiExperienceLevel,
  OutputLanguageOption,
  StudentFormInput,
  YearsExperienceOption,
} from "@/types/prompt";

export interface GeneratePromptResult {
  markdown: string;
  filename: string;
  provider: "deterministic";
}

type LangKey = "id" | "en" | "mixed";

const EXPERIENCE_LENS: Record<YearsExperienceOption, Record<LangKey, string>> = {
  "<2": {
    id: "pengalaman <2 tahun (fokus pada kebiasaan kerja solid, langkah praktis yang jelas, dan quick win cepat)",
    en: "<2 years experience (focus on solid work habits, clear step-by-step execution, and immediate quick wins)",
    mixed:
      "pengalaman <2 tahun (fokus ke foundational habits, step-by-step execution yang jelas, dan quick win cepat)",
  },
  "2–5": {
    id: "pengalaman 2–5 tahun (fokus memangkas pekerjaan manual berulang, mempercepat eksekusi harian, dan membangun alur kerja yang dapat diulang)",
    en: "2–5 years experience (focus on eliminating repetitive manual bottlenecks, speeding daily work, and building repeatable workflows)",
    mixed:
      "pengalaman 2–5 tahun (fokus memangkas manual bottleneck, mempercepat daily execution, dan membangun repeatable workflow)",
  },
  "5–10": {
    id: "pengalaman 5–10 tahun (fokus pada leverage lintas tim, kerangka review, prioritas, dan otomasi pekerjaan rutin)",
    en: "5–10 years experience (focus on cross-team leverage, review gates, prioritization, and automating recurring operations)",
    mixed:
      "pengalaman 5–10 tahun (fokus ke cross-team leverage, review framework, prioritas, dan otomasi task rutin)",
  },
  "10+": {
    id: "pengalaman 10+ tahun (fokus pada kualitas keputusan strategis, dampak KPI utama, penyelarasan tim, dan playbook operasional)",
    en: "10+ years experience (focus on strategic tradeoffs, KPI impact, executive alignment, and team-wide playbooks)",
    mixed:
      "pengalaman 10+ tahun (fokus ke strategic tradeoffs, dampak KPI utama, alignment tim, dan scalable playbook)",
  },
};

const AI_LEVEL_DEPTH: Record<AiExperienceLevel, Record<LangKey, string>> = {
  Beginner: {
    id: "Beginner (gunakan bahasa sederhana tanpa jargon teknis yang membingungkan, langkah jelas, dan pemeriksaan hasil yang mudah diikuti)",
    en: "Beginner (use plain, jargon-free language, clear step-by-step actions, and straightforward validation checks)",
    mixed:
      "Beginner (gunakan bahasa yang simpel tanpa jargon rumit, langkah praktis yang jelas, dan validation check yang mudah diikuti)",
  },
  Intermediate: {
    id: "Intermediate (langsung ke alur kerja terstruktur, penanganan edge case, dan checklist verifikasi manusia tanpa pengenalan dasar AI)",
    en: "Intermediate (deliver a structured workflow, edge-case handling table, and human verification checklist without basic AI intros)",
    mixed:
      "Intermediate (langsung masuk ke structured workflow, tabel edge-case QC, dan human validation checklist tanpa teori dasar AI)",
  },
  Advanced: {
    id: "Advanced (tekankan desain sistem modular, penanganan error ketat, handoff antar-tool/otomasi, dan tata kelola yang scalable)",
    en: "Advanced (emphasize modular system architecture, strict error handling, tool/automation handoffs, and scalable governance)",
    mixed:
      "Advanced (tekankan modular system design, strict error handling, automation handoffs, dan scalable governance)",
  },
};

function cleanInlineText(raw: string): string {
  return raw.replace(/\s+/g, " ").trim();
}

function normalizeOptionalTools(raw: string): string | null {
  const cleaned = cleanInlineText(raw);
  if (!cleaned) return null;
  if (/^(belum ada|tidak ada|ga ada|gak ada|none|n\/a|nil|-+)$/i.test(cleaned)) {
    return null;
  }
  return cleaned;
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

function toLangKey(resolvedLanguage: OutputLanguageOption): LangKey {
  if (resolvedLanguage === "English") return "en";
  if (resolvedLanguage === "Mixed") return "mixed";
  return "id";
}

/**
 * Builds deterministic YAML frontmatter directly from verified form inputs.
 */
function buildDeterministicFrontmatter(
  input: StudentFormInput,
  resolvedLanguage: OutputLanguageOption,
  generatedDate: string
): string {
  const safe = (val: string) => cleanInlineText(val).replace(/"/g, '\\"');
  const industry = getResolvedIndustry(input);
  const languageMode =
    resolvedLanguage === "Mixed" ? "Mixed (ID + EN)" : resolvedLanguage;

  return [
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
  ].join("\n");
}

function buildEnglishPromptBody(params: {
  role: string;
  industry: string;
  experienceClause: string | null;
  aiDepth: string;
  goal: string;
  successMeasure: string | null;
  challenge: string;
  blockersText: string | null;
  tasksText: string;
  toolsText: string | null;
  expectedOutcome: string;
}): string {
  const {
    role,
    industry,
    experienceClause,
    aiDepth,
    goal,
    successMeasure,
    challenge,
    blockersText,
    tasksText,
    toolsText,
    expectedOutcome,
  } = params;

  const senioritySummary = experienceClause
    ? ` with ${experienceClause}`
    : "";
  const toolsSummary = toolsText
    ? `Current tools: ${toolsText}.`
    : "Current tools: none specified yet (recommend realistic starter tools from scratch).";
  const measureLine = successMeasure
    ? ` Measure of success: ${successMeasure}.`
    : "";
  const blockersLine = blockersText
    ? ` Recurring blockers: ${blockersText}.`
    : "";

  return [
    `# ${role} (${industry}): ${goal}`,
    ``,
    `## 1. Context & Mindset Anchor`,
    `- **Persona & Calibration:** ${role} in ${industry}${senioritySummary}; AI experience calibrated to ${aiDepth}.`,
    `- **Goal & Challenge:** Main goal is "${goal}"${successMeasure ? ` (success indicator: "${successMeasure}")` : ""}. Core challenge: "${challenge}"${blockersText ? `; blockers: ${blockersText}` : ""}.`,
    `- **Focus & Tool Stack:** Priority AI tasks cover ${tasksText}. ${toolsSummary} Expected deliverable: "${expectedOutcome}".`,
    ``,
    `## 2. Master Prompt (Ready to Paste to Your AI)`,
    "```text",
    `Act as a senior AI Workflow Strategist & Operations Practitioner specializing in ${industry}. I work as a ${role} in ${industry}${senioritySummary}, at an AI experience level of ${aiDepth}.`,
    ``,
    `My context:`,
    `- Main goal: ${goal}.${measureLine}`,
    `- Biggest challenge: ${challenge}.${blockersLine}`,
    `- Priority tasks I want help with: ${tasksText}.`,
    `- ${toolsSummary}`,
    `- Target deliverable I want to end up with: ${expectedOutcome}.`,
    ``,
    `ONE-SHOT FINAL EXECUTION RULE:`,
    `Execute immediately in ONE complete, well-structured response in English. Do NOT ask clarifying, warm-up, or confirmation questions, do NOT wait for my reply, and do NOT output sub-prompts or reusable prompt templates asking me to prompt again. Deliver the final actionable solution directly covering all 6 sections below:`,
    ``,
    `1. Mindset Insight & Program Purpose: Explain why solving this manual bottleneck matters right now for a ${role} at my experience level, present a Hidden Risk/Cost table if staying manual, compare BEFORE vs AFTER workflow, and define measurable success indicators (explicitly noting targets must be validated against real operational data, not assumed upfront).`,
    `2. Real-World Workplace Case & Story Walkthrough: Create 1 realistic illustrative workplace scenario common in ${industry} for a ${role} (clearly labeled as an illustrative scenario, never fabricated company data). Walk through it end-to-end like a short workday story: raw input/problem arrives -> real tool opened -> AI step executed -> how I catch an anomaly at the human review gate -> final output delivered in real work.`,
    `3. Practical Tool Options (3–5 Options): Recommend 3–5 genuinely usable, real-world tools/workflows built around ${toolsText ? `my current tools (${toolsText}) plus optional practical complementary tools` : "accessible starter tools from scratch"}. Compare implementation effort, pros, cons, and license/cost caveats; highlight #1 Quick Win (try today) and a Starter Stack (Input -> AI -> Output).`,
    `4. Workflow Flowchart: Connect directly to the story walkthrough using numbered steps plus a valid Mermaid flowchart TD diagram (Input -> Data Prep -> AI Process -> Human Review with Valid/Invalid loop -> Final Output), reinforcing that humans keep final decision control.`,
    `5. Final Deliverable (${expectedOutcome}): Directly build the complete ready-to-use solution for "${expectedOutcome}" calibrated to ${aiDepth} — NO follow-up prompts to copy-paste again. Include concrete output structure/skeleton, folder or input schema labeled as dummy example, ready-to-apply rules/formulas/SOPs, an Edge Cases & Quality Control table, and a Human Validation Checklist.`,
    `6. 3-Phase Roadmap & Governance: Lay out Phase 1 Quick Win (Day 1) -> Phase 2 Standardization (Week 1) -> Phase 3 Workflow Automation, plus practical privacy & governance rules (anonymise PII/confidential data, test with dummy data first, and never rely solely on AI for high-stakes decisions).`,
    ``,
    `Guardrails: Never invent statistics, company facts, or software pricing/licenses; separate verified facts from explicit assumptions clearly; flag where real user data is required before acting.`,
    "```",
  ].join("\n");
}

function buildIndonesianPromptBody(params: {
  isMixed: boolean;
  role: string;
  industry: string;
  experienceClause: string | null;
  aiDepth: string;
  goal: string;
  successMeasure: string | null;
  challenge: string;
  blockersText: string | null;
  tasksText: string;
  toolsText: string | null;
  expectedOutcome: string;
}): string {
  const {
    isMixed,
    role,
    industry,
    experienceClause,
    aiDepth,
    goal,
    successMeasure,
    challenge,
    blockersText,
    tasksText,
    toolsText,
    expectedOutcome,
  } = params;

  const senioritySummary = experienceClause
    ? ` dengan ${experienceClause}`
    : "";
  const toolsSummary = toolsText
    ? `Tools yang dipakai saat ini: ${toolsText}.`
    : "Tools saat ini belum tersedia (rekomendasikan starter tools yang realistis dari nol).";
  const measureLine = successMeasure
    ? ` Indikator keberhasilan: ${successMeasure}.`
    : "";
  const blockersLine = blockersText
    ? ` Hambatan yang sering muncul: ${blockersText}.`
    : "";
  const langInstruction = isMixed
    ? "campuran Bahasa Indonesia yang natural dengan istilah teknis Bahasa Inggris yang relevan"
    : "Bahasa Indonesia yang jelas, terstruktur, dan langsung aplikatif";

  return [
    `# ${role} (${industry}): ${goal}`,
    ``,
    `## 1. Konteks & Jangkar Pola Pikir`,
    `- **Persona & Kalibrasi:** ${role} di industri ${industry}${senioritySummary}; level AI dikalibrasi untuk ${aiDepth}.`,
    `- **Tujuan & Tantangan:** Target utama adalah "${goal}"${successMeasure ? ` (indikator keberhasilan: "${successMeasure}")` : ""}. Tantangan terbesar: "${challenge}"${blockersText ? `; penghambat utama: ${blockersText}` : ""}.`,
    `- **Fokus & Tools:** Prioritas tugas AI mencakup ${tasksText}. ${toolsSummary} Hasil akhir yang dituju: "${expectedOutcome}".`,
    ``,
    `## 2. Master Prompt (Siap Tempel ke AI Pilihan Anda)`,
    "```text",
    `Bertindaklah sebagai senior AI Workflow Strategist & praktisi operasional yang ahli di industri ${industry}. Saya bekerja sebagai ${role} di industri ${industry}${senioritySummary}, dengan level pengalaman AI ${aiDepth}.`,
    ``,
    `Konteks saya:`,
    `- Target utama: ${goal}.${measureLine}`,
    `- Tantangan terbesar saat ini: ${challenge}.${blockersLine}`,
    `- Tugas prioritas yang ingin dibantu AI: ${tasksText}.`,
    `- ${toolsSummary}`,
    `- Hasil final yang ingin saya dapatkan: ${expectedOutcome}.`,
    ``,
    `PERINTAH EKSEKUSI FINAL SATU KALI:`,
    `Langsung eksekusi sekarang dalam SATU respons lengkap menggunakan ${langInstruction}. DILARANG mengajukan pertanyaan klarifikasi, pemanasan, atau menunggu konfirmasi saya, dan DILARANG menghasilkan prompt baru atau template prompt yang menyuruh saya mengirim prompt ulang. Berikan langsung hasil final yang lengkap mencakup seluruh 6 bagian berikut:`,
    ``,
    `1. Insight Mindset & Tujuan Program: jelaskan urgensi mengatasi bottleneck manual ini untuk peran ${role} pada level pengalaman saya, sajikan tabel Risiko/Biaya Tersembunyi jika tetap manual, bandingkan alur BEFORE vs AFTER, dan tetapkan indikator keberhasilan terukur (catatan: target harus diuji pada data aktual, bukan diasumsikan sejak awal).`,
    `2. Kasus Nyata Dunia Kerja & Story Walkthrough: ciptakan 1 skenario kasus kerja yang sangat realistis dan sering terjadi pada peran ${role} di industri ${industry} (beri label jelas sebagai skenario ilustratif, bukan data perusahaan nyata). Sambungkan menjadi walkthrough berurutan bergaya cerita ringan dari awal hingga akhir: data/masalah datang -> tool nyata yang dibuka -> proses AI dijalankan -> cara saya mengecek anomali di human review gate -> hasil akhir dipakai dalam pekerjaan nyata.`,
    `3. Opsi Tools Nyata (3–5 Opsi): rekomendasikan 3–5 tools atau alur kerja AI yang benar-benar bisa dipakai sehari-hari, bertumpu pada ${toolsText ? `tools saya saat ini (${toolsText}) ditambah rekomendasi tool baru pelengkap yang opsional & realistis` : "starter tools yang mudah diakses dari nol"}. Bandingkan tingkat usaha, pro, kontra, serta batasan lisensi/biaya; sorot #1 Quick Win (bisa dicoba hari ini) dan Starter Stack (Input -> AI -> Output).`,
    `4. Flowchart Workflow: hubungkan langsung dengan cerita walkthrough di atas lewat langkah bernomor serta diagram Mermaid flowchart TD (Input -> Persiapan Data -> Proses AI -> Review Manusia dengan loop Valid/Tidak Valid -> Output Akhir), dengan penegasan kontrol keputusan tetap di tangan manusia.`,
    `5. Hasil Final (${expectedOutcome}): langsung berikan solusi/hasil final siap pakai untuk "${expectedOutcome}" sesuai kalibrasi ${aiDepth} — tanpa menyuruh saya copy-paste prompt tambahan lagi. Sertakan kerangka output final, struktur folder/skema input berlabel contoh dummy, aturan/formula/SOP siap pakai, tabel Edge Cases & Quality Control, serta Human Validation Checklist.`,
    `6. Roadmap 3 Fase & Governance: susun Phase 1 Quick Win (Hari 1) -> Phase 2 Standardisasi (Minggu 1) -> Phase 3 Workflow Automation, ditambah aturan privasi & tata kelola (anonimkan PII/data rahasia, uji dengan data dummy lebih dulu, dan jangan jadikan AI penentu tunggal keputusan berisiko tinggi).`,
    ``,
    `Guardrails: jangan mengarang statistik, fakta perusahaan, atau harga/lisensi; bedakan fakta vs asumsi secara eksplisit; tandai data apa yang perlu disiapkan pengguna sebelum eksekusi nyata.`,
    "```",
  ].join("\n");
}

/**
 * Generates a deterministic, systematically structured Markdown (.md) prompt pack
 * cleanly in JavaScript without calling external LLM APIs. Only the participant's
 * form entries change the inserted context while keeping the instruction notice uniform.
 */
export async function generateImprovedPrompt(
  input: StudentFormInput,
  uiLang: Language = "id"
): Promise<GeneratePromptResult> {
  const resolvedLanguage = resolvePromptOutputLanguage(input, uiLang);
  const langKey = toLangKey(resolvedLanguage);
  const generatedDate = new Date().toISOString().split("T")[0];

  const role = cleanInlineText(input.currentRole);
  const industry = cleanInlineText(getResolvedIndustry(input));
  const experienceClause = input.yearsOfExperience
    ? EXPERIENCE_LENS[input.yearsOfExperience][langKey]
    : null;
  const aiDepth = AI_LEVEL_DEPTH[input.aiExperienceLevel][langKey];
  const goal = cleanInlineText(input.mainGoal);
  const successMeasure = cleanInlineText(input.successMeasure) || null;
  const challenge = cleanInlineText(input.biggestChallenge);
  const resolvedBlockers = getResolvedBlockers(input).map(cleanInlineText);
  const blockersText =
    resolvedBlockers.length > 0 ? resolvedBlockers.join(", ") : null;
  const tasksText = getResolvedAiTasks(input).map(cleanInlineText).join(", ");
  const toolsText = normalizeOptionalTools(input.workTools);
  const expectedOutcome = cleanInlineText(input.expectedOutcome);

  const frontmatter = buildDeterministicFrontmatter(
    input,
    resolvedLanguage,
    generatedDate
  );

  const params = {
    role,
    industry,
    experienceClause,
    aiDepth,
    goal,
    successMeasure,
    challenge,
    blockersText,
    tasksText,
    toolsText,
    expectedOutcome,
  };

  const body =
    langKey === "en"
      ? buildEnglishPromptBody(params)
      : buildIndonesianPromptBody({ ...params, isMixed: langKey === "mixed" });

  return {
    markdown: `${frontmatter}\n\n${body}`,
    filename: buildAutoFilename(input),
    provider: "deterministic",
  };
}
