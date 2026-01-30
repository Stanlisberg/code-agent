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
          Agent Coding Interface
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          {/* Groq • Codex • Meta Llama */}
          {/* Gemini CLI */}
        </p>
      </header>

      {/* Custom Panels */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-1 gap-0.5 bg-border overflow-hidden">
        {/* <AgentPanel
          agent={agents.groq}
          color="claude"
          onSubmit={(prompt, files) => submitToAgent("groq", prompt, files)}
        /> */}
        <AgentPanel
          agent={agents.gemini}
          color="codex"
          onSubmit={(prompt, files) => submitToAgent("gemini", prompt, files)}
        />
        {/* <AgentPanel
          agent={agents.llama}
          color="gemini"
          onSubmit={(prompt, files) => submitToAgent("llama", prompt, files)}
        /> */}
      </div>

      {/* Input  section*/}
      <div className="border-t border-border">
        {/* <PromptInput onSubmit={submitToAll} /> */}
        <PromptInput
          // onSubmit={(prompt, files) => {
          //   submitToAll(prompt, files);
          // }}
          onSubmit={(prompt, files) => submitToAgent("gemini", prompt, files)}
        />
      </div>
    </main>
  );
}
