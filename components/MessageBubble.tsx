"use client";

import { Message } from "@/store/agentStore";
import { cn } from "@/lib/utils";
import { User, Bot, Paperclip, AlertCircle } from "lucide-react";
import { ThreeDots } from "react-loader-spinner";

interface MessageBubbleProps {
  message: Message;
  color: "claude" | "codex" | "gemini";
}

const bgClasses = {
  claude: "bg-claude/10 border-claude/20",
  codex: "bg-codex/10 border-codex/20",
  gemini: "bg-gemini/10 border-gemini/20",
};

export function MessageBubble({ message, color }: MessageBubbleProps) {
  const isUser = message.role === "user";
  return (
    <div className={cn("flex gap-3", isUser && "flex-row-reverse")}>
      <div
        className={cn(
          "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
          isUser ? "bg-muted" : bgClasses[color],
        )}
      >
        {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
      </div>

      <div
        className={cn(
          "flex-1 max-w-[85%] rounded-lg px-4 py-3 border",
          isUser ? "bg-muted border-border" : bgClasses[color],
        )}
      >
        {message.error && (
          <div className="flex items-start gap-2 mb-3 p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium text-red-500 mb-1">Error</p>
              <p className="text-sm text-red-400">{message.error}</p>
              {message.error.includes("quota") && (
                <p className="text-xs text-red-400 mt-2">
                  💡 Tip: Check your API key and billing status, or wait a few
                  minutes before trying again.
                </p>
              )}
              {message.error.includes("authentication") && (
                <p className="text-xs text-red-400 mt-2">
                  💡 Tip: Your API key may be invalid. Check your .env.local
                  file.
                </p>
              )}
              {message.error.includes("401") && (
                <p className="text-xs text-red-400 mt-2">
                  💡 Tip: Invalid API key. Make sure your .env.local has the
                  correct key.
                </p>
              )}
              {message.error.includes("429") && (
                <p className="text-xs text-red-400 mt-2">
                  💡 Tip: Rate limit exceeded. Wait a few minutes or add credits
                  to your account.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Attached files */}
        {message.files && message.files.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-2">
            {message.files.map((file, i) => (
              <div
                key={i}
                className="flex items-center gap-1.5 px-2 py-1 bg-background/50 rounded text-xs"
              >
                {file.preview ? (
                  <img
                    src={file.preview}
                    alt={file.name}
                    className="w-6 h-6 rounded object-cover"
                  />
                ) : (
                  // <Paperclip className="w-3 h-3" />
                  ""
                )}
                <span className="truncate max-w-[100px]">{file.name}</span>
              </div>
            ))}
          </div>
        )}

        {/* Message content */}
        <div className="text-sm whitespace-pre-wrap terminal-output">
          {message.content}
          {message.isStreaming && !message.error && (
            <ThreeDots
              height="30"
              width="30"
              color="#fff"
              ariaLabel="loading"
            />
          )}
        </div>

        {/* Tool calls summary */}
        {message.toolCalls && message.toolCalls.length > 0 && (
          <div className="mt-2 pt-2 border-t border-border/50">
            <p className="text-xs text-muted-foreground">
              {message.toolCalls.length} tool call(s) executed
            </p>
          </div>
        )}

        {/* Timestamp */}
        <p className="text-xs text-muted-foreground mt-2">
          {new Date(message.timestamp).toLocaleTimeString()}
        </p>
      </div>
    </div>
  );
}
