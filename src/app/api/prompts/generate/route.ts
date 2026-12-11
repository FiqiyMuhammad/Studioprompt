import { NextResponse } from "next/server";
import type { Language } from "@/lib/i18n";
import { getRequiredProgress } from "@/lib/prompt-generator";
import { getSessionUserFromCookies } from "@/lib/server/auth";
import { generateImprovedPrompt } from "@/lib/server/improve-prompt-skill";
import type { StudentFormInput } from "@/types/prompt";

export async function POST(request: Request) {
  try {
    const sessionUser = await getSessionUserFromCookies();
    if (!sessionUser) {
      return NextResponse.json(
        { error: "Unauthorized. Please sign in first." },
        { status: 401 }
      );
    }

    const body = (await request.json()) as {
      formData?: StudentFormInput;
      lang?: Language;
    };

    if (!body?.formData) {
      return NextResponse.json(
        { error: "Missing student form data." },
        { status: 400 }
      );
    }

    const progress = getRequiredProgress(body.formData);
    if (!progress.isComplete) {
      return NextResponse.json(
        { error: "Please complete all required fields first." },
        { status: 400 }
      );
    }

    const uiLang: Language = body.lang === "en" ? "en" : "id";
    const result = await generateImprovedPrompt(body.formData, uiLang);

    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    console.error("[prompts/generate] error:", err);
    return NextResponse.json(
      { error: "Unable to generate prompt right now. Please try again." },
      { status: 500 }
    );
  }
}
