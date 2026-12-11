export type IndustryOption =
  | "Manufacturing"
  | "Logistics"
  | "Energy"
  | "Retail"
  | "Finance"
  | "Education"
  | "Government"
  | "Healthcare"
  | "Tech"
  | "Other";

export type YearsExperienceOption = "<2" | "2–5" | "5–10" | "10+";

export type BlockerOption =
  | "Not enough time"
  | "Too much manual work"
  | "Scattered data"
  | "Unclear process"
  | "Hard decisions"
  | "Skills gap"
  | "Team resistance"
  | "Other";

export type AiTaskOption =
  | "Writing & emails"
  | "Reports & summaries"
  | "Data analysis"
  | "Research"
  | "Planning & decisions"
  | "Meeting notes"
  | "SOPs & docs"
  | "Presentations"
  | "Automating repeat work"
  | "Other";

export type OutputLanguageOption = "Bahasa Indonesia" | "English" | "Mixed";

export type AiExperienceLevel = "Beginner" | "Intermediate" | "Advanced";

export interface StudentUser {
  id: string;
  email: string;
  fullName: string;
  program?: string;
  createdAt: string;
}

export interface StudentFormInput {
  // 1. Background
  currentRole: string;
  industry: IndustryOption | "";
  industryOther: string;
  yearsOfExperience: YearsExperienceOption | "";

  // 2. Goals
  mainGoal: string;
  successMeasure: string;

  // 3. Challenges
  biggestChallenge: string;
  blockers: BlockerOption[];
  blockersOther: string;

  // 4. Needs
  aiTasks: AiTaskOption[];
  aiTasksOther: string;
  workTools: string;

  // 5. Expected outcomes
  expectedOutcome: string;
  outputLanguage: OutputLanguageOption | "";

  // 6. AI experience
  aiExperienceLevel: AiExperienceLevel;
}
