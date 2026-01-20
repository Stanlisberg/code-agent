// "use client";

// import { useState } from "react";
// import { motion, AnimatePresence } from "framer-motion";
// import { Bot, ChevronDown, Terminal, FileCode, Wrench } from "lucide-react";
// import { AgentState } from "@/store/agentStore";
// import { MessageBubble } from "./MessageBubble";
// import { ToolCallInspector } from "./ToolCallInspector";
// import { FileDiffViewer } from "./FileDiffViewer";
// import { cn } from "@/lib/utils";

// interface AgentPanelProps {
//   agent: AgentState;
//   color: "claude" | "codex" | "gemini";
//   onSubmit: (prompt: string, files?: File[]) => void;
// }

// const colorClasses = {
//   claude: "text-claude border-claude/50",
//   codex: "text-codex border-codex/50",
//   gemini: "text-gemini border-gemini/50",
// };

// const bgClasses = {
//   claude: "bg-claude/10",
//   codex: "bg-codex/10",
//   gemini: "bg-gemini/10",
// };

// export function AgentPanel({ agent, color, onSubmit }: AgentPanelProps) {
//   const [activeTab, setActiveTab] = useState<"chat" | "tools" | "diffs">(
//     "chat",
//   );
//   const [isExpanded, setIsExpanded] = useState(true);

//   return (
//     <div className="flex flex-col bg-card h-full">
//       {/* Header */}
//       <div
//         className={cn(
//           "flex items-center justify-between px-4 py-3 border-b border-border cursor-pointer flex-shrink-0",
//           agent.isProcessing && "agent-active",
//           colorClasses[color],
//         )}
//         onClick={() => setIsExpanded(!isExpanded)}
//       >
//         <div className="flex items-center gap-3">
//           <div className={cn("p-2 rounded-lg", bgClasses[color])}>
//             <Bot className="w-4 h-4" />
//           </div>
//           <div>
//             <h2 className="font-medium text-foreground">{agent.name}</h2>
//             <p className="text-xs text-muted-foreground">
//               {agent.isProcessing
//                 ? "Processing..."
//                 : agent.isConnected
//                   ? "Connected"
//                   : "Disconnected"}
//             </p>
//           </div>
//         </div>
//         <ChevronDown
//           className={cn(
//             "w-4 h-4 text-muted-foreground transition-transform",
//             !isExpanded && "-rotate-90",
//           )}
//         />
//       </div>

//       {isExpanded && (
//         <div className="flex-1 flex flex-col min-h-0">
//           {/* Tabs */}
//           <div className="flex border-b border-border flex-shrink-0">
//             <TabButton
//               active={activeTab === "chat"}
//               onClick={() => setActiveTab("chat")}
//               icon={<Terminal className="w-3.5 h-3.5" />}
//               label="Chat"
//             />
//             <TabButton
//               active={activeTab === "tools"}
//               onClick={() => setActiveTab("tools")}
//               icon={<Wrench className="w-3.5 h-3.5" />}
//               label="Tools"
//               badge={agent.currentToolCalls.length}
//             />
//             <TabButton
//               active={activeTab === "diffs"}
//               onClick={() => setActiveTab("diffs")}
//               icon={<FileCode className="w-3.5 h-3.5" />}
//               label="Diffs"
//             />
//           </div>

//           {/* Content */}
//           <div className="flex-1 overflow-y-auto p-4 min-h-0">
//             {activeTab === "chat" && (
//               <div className="space-y-4">
//                 {agent.messages.length === 0 ? (
//                   <p className="text-sm text-muted-foreground text-center py-8">
//                     No messages yet. Submit a prompt to start.
//                   </p>
//                 ) : (
//                   agent.messages.map((msg) => (
//                     <MessageBubble key={msg.id} message={msg} color={color} />
//                   ))
//                 )}
//                 {agent.isProcessing && (
//                   <div className="flex items-center gap-2 text-muted-foreground">
//                     <motion.div
//                       className={cn("w-2 h-2 rounded-full", bgClasses[color])}
//                       animate={{ scale: [1, 1.2, 1] }}
//                       transition={{ repeat: Infinity, duration: 1 }}
//                     />
//                     <span className="text-sm">Thinking...</span>
//                   </div>
//                 )}
//               </div>
//             )}

//             {activeTab === "tools" && (
//               <ToolCallInspector toolCalls={agent.currentToolCalls} />
//             )}

//             {activeTab === "diffs" && (
//               <FileDiffViewer
//                 diffs={agent.messages.flatMap((m) => m.fileDiffs || [])}
//               />
//             )}
//           </div>
//         </div>
//       )}
//     </div>
//   );
// }

// function TabButton({
//   active,
//   onClick,
//   icon,
//   label,
//   badge,
// }: {
//   active: boolean;
//   onClick: () => void;
//   icon: React.ReactNode;
//   label: string;
//   badge?: number;
// }) {
//   return (
//     <button
//       onClick={onClick}
//       className={cn(
//         "flex items-center gap-2 px-4 py-2 text-sm transition-colors relative",
//         active
//           ? "text-foreground border-b-2 border-foreground"
//           : "text-muted-foreground hover:text-foreground",
//       )}
//     >
//       {icon}
//       {label}
//       {badge !== undefined && badge > 0 && (
//         <span className="absolute -top-1 -right-1 w-4 h-4 bg-accent text-xs flex items-center justify-center rounded-full">
//           {badge}
//         </span>
//       )}
//     </button>
//   );
// }

"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Bot, ChevronDown, Terminal, FileCode, Wrench } from "lucide-react";
import { AgentState } from "@/store/agentStore";
import { MessageBubble } from "./MessageBubble";
import { ToolCallInspector } from "./ToolCallInspector";
import { FileDiffViewer } from "./FileDiffViewer";
import { cn } from "@/lib/utils";

interface AgentPanelProps {
  agent: AgentState;
  color: "claude" | "codex" | "gemini";
  onSubmit: (prompt: string, files?: File[]) => void;
}

const colorClasses = {
  claude: "text-claude border-claude/50",
  codex: "text-codex border-codex/50",
  gemini: "text-gemini border-gemini/50",
};

const bgClasses = {
  claude: "bg-claude/10",
  codex: "bg-codex/10",
  gemini: "bg-gemini/10",
};

export function AgentPanel({ agent, color, onSubmit }: AgentPanelProps) {
  const [activeTab, setActiveTab] = useState<"chat" | "tools" | "diffs">(
    "chat",
  );
  const [isExpanded, setIsExpanded] = useState(true);


  // console.log(agent)

  return (
    <div className="flex flex-col h-full overflow-hidden bg-card">
      {/* Header */}
      <div
        className={cn(
          "flex items-center justify-between px-4 py-3 border-b border-border cursor-pointer flex-shrink-0",
          agent.isProcessing && "agent-active",
          colorClasses[color],
        )}
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-3">
          <div className={cn("p-2 rounded-lg", bgClasses[color])}>
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-medium text-foreground">{agent.name}</h2>
            <p className="text-xs text-muted-foreground">
              {agent.isProcessing
                ? "Processing..."
                : agent.isConnected
                  ? "Connected"
                  : "Disconnected"}
            </p>
          </div>
        </div>
        <ChevronDown
          className={cn(
            "w-4 h-4 text-muted-foreground transition-transform",
            !isExpanded && "-rotate-90",
          )}
        />
      </div>

      {/* Content - only render when expanded */}
      {isExpanded && (
        <>
          {/* Tabs */}
          <div className="flex border-b border-border flex-shrink-0">
            <TabButton
              active={activeTab === "chat"}
              onClick={() => setActiveTab("chat")}
              icon={<Terminal className="w-3.5 h-3.5" />}
              label="Chat"
            />
            <TabButton
              active={activeTab === "tools"}
              onClick={() => setActiveTab("tools")}
              icon={<Wrench className="w-3.5 h-3.5" />}
              label="Tools"
              badge={agent.currentToolCalls.length}
            />
            <TabButton
              active={activeTab === "diffs"}
              onClick={() => setActiveTab("diffs")}
              icon={<FileCode className="w-3.5 h-3.5" />}
              label="Diffs"
            />
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto p-4">
            {activeTab === "chat" && (
              <div className="space-y-4">
                {agent.messages.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    No messages yet. Submit a prompt to start.
                  </p>
                ) : (
                  agent.messages.map((msg) => (
                    <MessageBubble key={msg.id} message={msg} color={color} />
                  ))
                )}
                {agent.isProcessing && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <motion.div
                      className={cn("w-2 h-2 rounded-full", bgClasses[color])}
                      animate={{ scale: [1, 1.2, 1] }}
                      transition={{ repeat: Infinity, duration: 1 }}
                    />
                    <span className="text-sm">Thinking...</span>
                  </div>
                )}
              </div>
            )}

            {activeTab === "tools" && (
              <ToolCallInspector toolCalls={agent.currentToolCalls} />
            )}

            {activeTab === "diffs" && (
              <FileDiffViewer
                diffs={agent.messages.flatMap((m) => m.fileDiffs || [])}
              />
            )}
          </div>
        </>
      )}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  label,
  badge,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  badge?: number;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center gap-2 px-4 py-2 text-sm transition-colors relative",
        active
          ? "text-foreground border-b-2 border-foreground"
          : "text-muted-foreground hover:text-foreground",
      )}
    >
      {icon}
      {label}
      {badge !== undefined && badge > 0 && (
        <span className="absolute -top-1 -right-1 w-4 h-4 bg-accent text-xs flex items-center justify-center rounded-full">
          {badge}
        </span>
      )}
    </button>
  );
}
