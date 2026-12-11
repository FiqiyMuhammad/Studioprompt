import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";

export const metadata: Metadata = {
  title: "Prompt Studio — Student Context Builder",
  description:
    "The student prompt studio for structured AI execution. Fill your background and export a Markdown (.md) prompt.",
  icons: {
    icon: [
      { url: "/favicon.ico", type: "image/x-icon" },
      { url: "/logo/Logo_revou.png", sizes: "480x480", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: [
      { url: "/logo/Logo_revou.png", sizes: "480x480", type: "image/png" },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className="font-sans antialiased bg-[#faf9f6] text-[#1D1D1F] dark:bg-[#0a0a0a] dark:text-[#f5f5f5] min-h-screen transition-colors duration-200 selection:bg-[#FFE54C] selection:text-[#1D1D1F]"
      >
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
