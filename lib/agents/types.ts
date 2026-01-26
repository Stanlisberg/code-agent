export interface FileAttachment {
  name: string;
  type: string;
  content: string; // text or base64
}

export interface StreamCallbacks {
  onContent: (content: string) => void;
  onToolCall: (toolCall: ToolCallEvent) => void;
  onFileDiff: (diff: FileDiffEvent) => void;
}

export interface ToolCallEvent {
  id: string;
  name: string;
  args: Record<string, unknown>;
  status: "pending" | "running" | "completed" | "error";
  result?: string;
  timestamp: number;
}

export interface FileDiffEvent {
  path: string;
  original: string;
  modified: string;
  timestamp: number;
}

export interface Agent {
  stream(
    prompt: string,
    files: FileAttachment[],
    callbacks: StreamCallbacks,
  ): Promise<void>;
}
