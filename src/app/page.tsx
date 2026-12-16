"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import { StudentFormInput, StudentUser } from "@/types/prompt";
import { Language } from "@/lib/i18n";
import {
  clearActiveTabSession,
  fetchCurrentSession,
  getStoredLanguage,
  hasActiveTabSession,
  markTabSessionActive,
  setStoredLanguage,
  signOutStudent,
} from "@/lib/storage";
import { TopBar } from "@/components/TopBar";
import { AuthView } from "@/components/AuthView";
import { PromptWorkspace } from "@/components/PromptWorkspace";

function createEmptyForm(): StudentFormInput {
  return {
    currentRole: "",
    industry: "",
    industryOther: "",
    yearsOfExperience: "",
    mainGoal: "",
    successMeasure: "",
    biggestChallenge: "",
    blockers: [],
    blockersOther: "",
    aiTasks: [],
    aiTasksOther: "",
    workTools: "",
    expectedOutcome: "",
    outputLanguage: "",
    aiExperienceLevel: "Beginner",
  };
}

const emptySubscribe = () => () => {};

function PromptStudioApp() {
  const [lang, setLang] = useState<Language>(() => getStoredLanguage());
  const [user, setUser] = useState<StudentUser | null>(null);
  const [sessionLoaded, setSessionLoaded] = useState(
    () => !hasActiveTabSession()
  );
  const [justSignedOut, setJustSignedOut] = useState(false);
  const [skipAuthIntro, setSkipAuthIntro] = useState(false);

  const [formData, setFormData] = useState<StudentFormInput>(() =>
    createEmptyForm()
  );

  useEffect(() => {
    let active = true;
    if (!hasActiveTabSession()) {
      void signOutStudent();
      return () => {
        active = false;
      };
    }

    fetchCurrentSession()
      .then((sessionUser) => {
        if (!active) return;
        if (!sessionUser) {
          clearActiveTabSession();
        }
        setUser(sessionUser);
        setSessionLoaded(true);
      })
      .catch(() => {
        if (active) {
          clearActiveTabSession();
          setSessionLoaded(true);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const handleChangeLang = (nextLang: Language) => {
    setLang(nextLang);
    setStoredLanguage(nextLang);
  };

  const handleAuthenticated = (authedUser: StudentUser) => {
    markTabSessionActive();
    setUser(authedUser);
    setJustSignedOut(false);
    setFormData(createEmptyForm());
  };

  const handleBackToLogin = async () => {
    clearActiveTabSession();
    await signOutStudent();
    setUser(null);
    setJustSignedOut(true);
    setSkipAuthIntro(true);
    setFormData(createEmptyForm());
  };

  const handleReset = () => {
    setFormData(createEmptyForm());
  };

  if (!sessionLoaded) {
    return <div className="min-h-[100dvh] bg-[#faf9f6] dark:bg-[#090909]" />;
  }

  if (!user) {
    return (
      <AuthView
        justSignedOut={justSignedOut}
        skipIntro={skipAuthIntro}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#faf9f6] dark:bg-[#090909] transition-colors overflow-x-hidden">
      <TopBar
        lang={lang}
        onChangeLang={handleChangeLang}
        onBackToLogin={handleBackToLogin}
      />

      <PromptWorkspace
        lang={lang}
        formData={formData}
        onChangeForm={setFormData}
        onReset={handleReset}
      />
    </div>
  );
}

export default function HomePage() {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!isClient) {
    return <div className="min-h-[100dvh] bg-[#faf9f6] dark:bg-[#090909]" />;
  }

  return <PromptStudioApp />;
}
