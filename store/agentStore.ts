import { showErrorToast } from "@/utils/toast";
import { create } from "zustand";

export type AgentType = "groq" | "gemini" | "llama";
export type ToolCallStatus = "pending" | "running" | "completed" | "error";

export interface ToolCall {
  id: string;
  name: string;
  args: Record<string, unknown>;
  status: ToolCallStatus;
  result?: string;
  timestamp: number;
}

export interface FileDiff {
  path: string;
  original: string;
  modified: string;
  timestamp: number;
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  files?: { name: string; type: string; preview?: string }[];
  toolCalls?: ToolCall[];
  fileDiffs?: FileDiff[];
  timestamp: number;
  isStreaming?: boolean;
  error?: string;
}

export interface AgentState {
  name: string;
  type: AgentType;
  isConnected: boolean;
  isProcessing: boolean;
  messages: Message[];
  currentToolCalls: ToolCall[];
  error?: string;
}

interface AgentStore {
  agents: Record<AgentType, AgentState>;
  submitToAgent: (
    agent: AgentType,
    prompt: string,
    files?: File[],
  ) => Promise<void>;
  submitToAll: (prompt: string, files?: File[]) => Promise<void>;
  addMessage: (agent: AgentType, message: Message) => void;
  updateMessage: (agent: AgentType, messageId: string, content: string) => void;
  updateToolCall: (agent: AgentType, toolCall: ToolCall) => void;
  setProcessing: (agent: AgentType, processing: boolean) => void;
  setConnected: (agent: AgentType, connected: boolean) => void;
  clearToolCalls: (agent: AgentType) => void;
}

const initialAgentState = (name: string, type: AgentType): AgentState => ({
  name,
  type,
  isConnected: false,
  isProcessing: false,
  messages: [],
  currentToolCalls: [],
});

export const useAgentStore = create<AgentStore>((set, get) => ({
  agents: {
    groq: initialAgentState("Groq Agent", "groq"),
    gemini: initialAgentState("Gemini CLI", "gemini"),
    llama: initialAgentState("Meta Llama", "llama"),
  },

  submitToAgent: async (agentType, prompt, files) => {
    const { addMessage, updateMessage, setProcessing } = get();

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: prompt,
      files: files?.map((f) => ({
        name: f.name,
        type: f.type,
        preview: f.type.startsWith("image/")
          ? URL.createObjectURL(f)
          : undefined,
      })),
      timestamp: Date.now(),
    };

    addMessage(agentType, userMessage);
    setProcessing(agentType, true);

    // Create the streaming assistant message immediately
    const assistantMessageId = crypto.randomUUID();
    const assistantMessage: Message = {
      id: assistantMessageId,
      role: "assistant",
      content: "",
      timestamp: Date.now(),
      isStreaming: true,
    };
    addMessage(agentType, assistantMessage);

    try {
      const formData = new FormData();
      formData.append("prompt", prompt);
      formData.append("agent", agentType);
      files?.forEach((f) => formData.append("files", f));

      const response = await fetch("/api/agent", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No response stream");

      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n");

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const data = line.slice(6).trim();
          if (data === "[DONE]") continue;
          if (!data) continue;

          try {
            const event = JSON.parse(data);

            if (event.type === "content") {
              updateMessage(agentType, assistantMessageId, event.content);
            } else if (event.type === "tool_call") {
              console.log("Tool call received:", event.toolCall);
              get().updateToolCall(agentType, event.toolCall);
            } else if (event.type === "file_diff") {
              console.log("File diff received:", event.diff);
              set((state) => ({
                agents: {
                  ...state.agents,
                  [agentType]: {
                    ...state.agents[agentType],
                    messages: state.agents[agentType].messages.map((msg) =>
                      msg.id === assistantMessageId
                        ? {
                            ...msg,
                            fileDiffs: [...(msg.fileDiffs || []), event.diff],
                          }
                        : msg,
                    ),
                  },
                },
              }));
            } else if (event.type === "error") {
              console.error(`Error from ${agentType}:`, event.error);
              // const errorMessage = event?.error?.error?.message || "Failed to get response.";
              const errorMessage = event.error || "Failed to get response.";

              showErrorToast(`${agentType} error: ${errorMessage}`);
              
              set((state) => ({
                agents: {
                  ...state.agents,
                  [agentType]: {
                    ...state.agents[agentType],
                    messages: state.agents[agentType].messages.map((msg) =>
                      msg.id === assistantMessageId
                        ? {
                            ...msg,
                            isStreaming: false,
                            error: errorMessage,
                          }
                        : msg,
                    ),
                  },
                },
              }));
            }
          } catch (e) {
            console.error("Failed to parse SSE data:", e, "Data:", data);
          }
        }
      }

      set((state) => ({
        agents: {
          ...state.agents,
          [agentType]: {
            ...state.agents[agentType],
            messages: state.agents[agentType].messages.map((msg) =>
              msg.id === assistantMessageId
                ? { ...msg, isStreaming: false }
                : msg,
            ),
          },
        },
      }));
    } catch (error) {
      console.error(`Error with ${agentType}:`, error);
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";

      showErrorToast(`${agentType} failed: ${errorMessage}`);

      set((state) => ({
        agents: {
          ...state.agents,
          [agentType]: {
            ...state.agents[agentType],
            messages: state.agents[agentType].messages.map((msg) =>
              msg.id === assistantMessageId
                ? {
                    ...msg,
                    isStreaming: false,
                    error: errorMessage,
                    content: msg.content || "Failed to get response",
                  }
                : msg,
            ),
          },
        },
      }));
    } finally {
      setProcessing(agentType, false);
      // set((state) => ({
      //   agents: {
      //     ...state.agents,
      //     [agentType]: {
      //       ...state.agents[agentType],
      //     },
      //   },
      // }));
    }
  },

  submitToAll: async (prompt, files) => {
    const { submitToAgent } = get();
    await Promise.all([
      submitToAgent("groq", prompt, files),
      submitToAgent("gemini", prompt, files),
      submitToAgent("llama", prompt, files),
    ]);
  },

  addMessage: (agent, message) =>
    set((state) => ({
      agents: {
        ...state.agents,
        [agent]: {
          ...state.agents[agent],
          messages: [...state.agents[agent].messages, message],
        },
      },
    })),

  updateMessage: (agent, messageId, newContent) =>
    set((state) => ({
      agents: {
        ...state.agents,
        [agent]: {
          ...state.agents[agent],
          messages: state.agents[agent].messages.map((msg) =>
            msg.id === messageId
              ? { ...msg, content: msg.content + newContent }
              : msg,
          ),
        },
      },
    })),

  updateToolCall: (agent, toolCall) =>
    set((state) => {
      const existing = state.agents[agent].currentToolCalls;
      const idx = existing.findIndex((t) => t.id === toolCall.id);
      const updated =
        idx >= 0
          ? existing.map((t, i) => (i === idx ? toolCall : t))
          : [...existing, toolCall];

      return {
        agents: {
          ...state.agents,
          [agent]: { ...state.agents[agent], currentToolCalls: updated },
        },
      };
    }),

  setProcessing: (agent, processing) =>
    set((state) => ({
      agents: {
        ...state.agents,
        [agent]: { ...state.agents[agent], isProcessing: processing },
      },
    })),

  setConnected: (agent, connected) =>
    set((state) => ({
      agents: {
        ...state.agents,
        [agent]: { ...state.agents[agent], isConnected: connected },
      },
    })),

  clearToolCalls: (agent) =>
    set((state) => ({
      agents: {
        ...state.agents,
        [agent]: { ...state.agents[agent], currentToolCalls: [] },
      },
    })),
}));
