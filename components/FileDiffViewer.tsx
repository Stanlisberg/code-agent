"use client";

import { useState } from "react";
import { FileDiff } from "@/store/agentStore";
import { cn } from "@/lib/utils";
import { FileCode, ChevronDown, Plus, Minus } from "lucide-react";
import { createPatch } from "diff";

interface FileDiffViewerProps {
  diffs: FileDiff[];
}

export function FileDiffViewer({ diffs }: FileDiffViewerProps) {
  const [expandedPath, setExpandedPath] = useState<string | null>(null);

  if (diffs.length === 0) {
    return (
      <p className="text-sm text-muted-foreground text-center py-8">
        No file changes to display.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {diffs.map((diff) => {
        const isExpanded = expandedPath === diff.path;
        const patch = createPatch(
          diff.path,
          diff.original,
          diff.modified,
          "original",
          "modified"
        );
        const lines = patch.split("\n").slice(4); // Skip header lines

        const stats = lines.reduce(
          (acc, line) => {
            if (line.startsWith("+") && !line.startsWith("+++")) acc.added++;
            if (line.startsWith("-") && !line.startsWith("---")) acc.removed++;
            return acc;
          },
          { added: 0, removed: 0 }
        );

        return (
          <div
            key={diff.path}
            className="border border-border rounded-lg overflow-hidden"
          >
            {/* Header */}
            <button
              onClick={() => setExpandedPath(isExpanded ? null : diff.path)}
              className="w-full flex items-center justify-between px-4 py-3 hover:bg-muted/50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <FileCode className="w-4 h-4 text-muted-foreground" />
                <span className="font-mono text-sm">{diff.path}</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1 text-green-500 text-xs">
                  <Plus className="w-3 h-3" />
                  {stats.added}
                </div>
                <div className="flex items-center gap-1 text-red-500 text-xs">
                  <Minus className="w-3 h-3" />
                  {stats.removed}
                </div>
                <ChevronDown
                  className={cn(
                    "w-4 h-4 text-muted-foreground transition-transform",
                    isExpanded && "rotate-180"
                  )}
                />
              </div>
            </button>

            {/* Diff content */}
            {isExpanded && (
              <div className="border-t border-border bg-muted/30 overflow-x-auto">
                <pre className="text-xs terminal-output">
                  {lines.map((line, i) => (
                    <div
                      key={i}
                      className={cn(
                        "px-4 py-0.5",
                        line.startsWith("+") &&
                          !line.startsWith("+++") &&
                          "diff-added",
                        line.startsWith("-") &&
                          !line.startsWith("---") &&
                          "diff-removed"
                      )}
                    >
                      {line}
                    </div>
                  ))}
                </pre>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
