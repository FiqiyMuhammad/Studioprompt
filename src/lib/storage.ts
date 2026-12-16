import { StudentUser } from "@/types/prompt";
import { Language } from "@/lib/i18n";

const LANG_KEY = "revou_prompt_lang_v1";
const TAB_SESSION_KEY = "revou_tab_session_v1";

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

export function hasActiveTabSession(): boolean {
  if (!isBrowser()) return false;
  return sessionStorage.getItem(TAB_SESSION_KEY) === "1";
}

export function markTabSessionActive(): void {
  if (!isBrowser()) return;
  sessionStorage.setItem(TAB_SESSION_KEY, "1");
}

export function clearActiveTabSession(): void {
  if (!isBrowser()) return;
  sessionStorage.removeItem(TAB_SESSION_KEY);
}

export function getStoredLanguage(): Language {
  if (!isBrowser()) return "id";
  const saved = localStorage.getItem(LANG_KEY);
  return saved === "en" ? "en" : "id";
}

export function setStoredLanguage(lang: Language): void {
  if (!isBrowser()) return;
  localStorage.setItem(LANG_KEY, lang);
}

interface AuthResponse {
  user?: StudentUser | null;
  error?: string;
}

async function postAuth(
  endpoint: string,
  payload?: Record<string, unknown>
): Promise<{ user?: StudentUser; error?: string }> {
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload ? JSON.stringify(payload) : undefined,
      credentials: "same-origin",
    });

    const data = (await res.json().catch(() => ({}))) as AuthResponse;
    if (!res.ok) {
      return { error: data.error || "Authentication failed." };
    }
    if (!data.user) {
      return { error: "Unexpected authentication response." };
    }
    return { user: data.user };
  } catch {
    return { error: "Network error. Please check your connection." };
  }
}

export async function fetchCurrentSession(): Promise<StudentUser | null> {
  try {
    const res = await fetch("/api/auth/session", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as AuthResponse;
    return data.user ?? null;
  } catch {
    return null;
  }
}

export async function signOutStudent(): Promise<void> {
  try {
    await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "same-origin",
    });
  } catch {
    // Ignore logout network error
  }
}

export async function registerStudent(params: {
  fullName?: string;
  email: string;
  password: string;
  program?: string;
}): Promise<{ user?: StudentUser; error?: string }> {
  return postAuth("/api/auth/register", params);
}

export async function loginStudent(params: {
  email: string;
  password: string;
}): Promise<{ user?: StudentUser; error?: string }> {
  return postAuth("/api/auth/login", params);
}
