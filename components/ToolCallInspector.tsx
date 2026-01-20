"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ToolCall } from "@/store/agentStore";
import { cn } from "@/lib/utils";
import {
  ChevronRight,
  CheckCircle,
  XCircle,
  Loader2,
  Clock,
} from "lucide-react";

interface ToolCallInspectorProps {
  toolCalls: ToolCall[];
}

const statusConfig = {
  pending: { icon: Clock, color: "text-yellow-500", label: "Pending" },
  running: { icon: Loader2, color: "text-blue-500", label: "Running" },
  completed: { icon: CheckCircle, color: "text-green-500", label: "Completed" },
  error: { icon: XCircle, color: "text-red-500", label: "Error" },
};

export function ToolCallInspector({ toolCalls }: ToolCallInspectorProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (toolCalls.length === 0) {
    return (
      <p className="text-sm text-muted-foreground text-center py-8">
        No tool calls to display.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {toolCalls.map((tool) => {
        const status = statusConfig[tool.status];
        const StatusIcon = status.icon;
        const isExpanded = expandedId === tool.id;

        return (
          <div
            key={tool.id}
            className="border border-border rounded-lg overflow-hidden"
          >
            {/* Header */}
            <button
              onClick={() => setExpandedId(isExpanded ? null : tool.id)}
              className="w-full flex items-center justify-between px-4 py-3 hover:bg-muted/50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <ChevronRight
                  className={cn(
                    "w-4 h-4 transition-transform",
                    isExpanded && "rotate-90"
                  )}
                />
                <span className="font-mono text-sm">{tool.name}</span>
              </div>
              <div className="flex items-center gap-2">
                <StatusIcon
                  className={cn(
                    "w-4 h-4",
                    status.color,
                    tool.status === "running" && "animate-spin"
                  )}
                />
                <span className={cn("text-xs", status.color)}>
                  {status.label}
                </span>
              </div>
            </button>

            {/* Expanded content */}
            <AnimatePresence>
              {isExpanded && (
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: "auto" }}
                  exit={{ height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="px-4 pb-4 space-y-3">
                    {/* Arguments */}
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">
                        Arguments
                      </p>
                      <pre className="text-xs bg-muted p-3 rounded overflow-x-auto terminal-output">
                        {JSON.stringify(tool.args, null, 2)}
                      </pre>
                    </div>

                    {/* Result */}
                    {tool.result && (
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">
                          Result
                        </p>
                        <pre className="text-xs bg-muted p-3 rounded overflow-x-auto terminal-output max-h-40 overflow-y-auto">
                          {tool.result}
                        </pre>
                      </div>
                    )}

                    {/* Timestamp */}
                    <p className="text-xs text-muted-foreground">
                      {new Date(tool.timestamp).toLocaleTimeString()}
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
