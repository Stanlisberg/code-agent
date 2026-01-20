"use client";

import { AgentPanel } from "@/components/AgentPanel";
import { PromptInput } from "@/components/PromptInput";
import { useAgentStore } from "@/store/agentStore";

export default function Home() {
  const { agents, submitToAgent, submitToAll } = useAgentStore();

  return (
    <main className="flex flex-col h-screen">
      {/* Header */}
      <header className="border-b border-border px-6 py-4">
        <h1 className="text-xl font-semibold tracking-tight">
          Multi-Agent Coding Interface
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Claude Code • Codex • Gemini CLI
        </p>
      </header>

      {/* Agent Panels */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-0.5 bg-border overflow-hidden">
        <AgentPanel
          agent={agents.claude}
          color="claude"
          onSubmit={(prompt, files) => submitToAgent("claude", prompt, files)}
        />
        <AgentPanel
          agent={agents.codex}
          color="codex"
          onSubmit={(prompt, files) => submitToAgent("codex", prompt, files)}
        />
        <AgentPanel
          agent={agents.gemini}
          color="gemini"
          onSubmit={(prompt, files) => submitToAgent("gemini", prompt, files)}
        />
      </div>

      {/* Unified Input */}
      <div className="border-t border-border">
        {/* <PromptInput onSubmit={submitToAll} /> */}
        <PromptInput
          // onSubmit={(prompt, files) => {
          //   console.log("🏠 Home received submit:", prompt); // 🔥 ADD THIS
          //   submitToAll(prompt, files);
          // }}
          onSubmit={(prompt, files) => submitToAgent("gemini", prompt, files)}
        />
      </div>
    </main>
  );
}



