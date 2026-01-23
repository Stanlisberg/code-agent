import type { Metadata } from "next";
import "./globals.css";
import ToastProvider from "@/utils/toast";

export const metadata: Metadata = {
  title: "Multi-Agent Coding Interface",
  description: "Interface for Claude Code, Codex, and Gemini CLI agents",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-background text-foreground antialiased">
        {children}
        <ToastProvider />
      </body>
    </html>
  );
}
