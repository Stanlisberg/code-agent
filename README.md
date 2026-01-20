# Multi-Agent Coding Interface

A unified interface for interacting with multiple AI coding agents: **Claude Code**, **OpenAI Codex**, and **Gemini CLI**.

## Features

- 🤖 **Multi-Agent Support**: Submit prompts to Claude, Codex, and Gemini simultaneously
- 📎 **Multi-Modal Input**: Attach images and code files to your prompts
- 🔧 **Tool Call Inspection**: See what tools each agent is calling in real-time
- 📝 **File Diff Viewer**: Inspect file changes with syntax-highlighted diffs
- ⚡ **Streaming Responses**: Real-time token streaming from all agents
- 📦 **Bun Executable**: Package as a standalone executable

## Prerequisites

- [Bun](https://bun.sh) v1.1.0 or higher
- API keys for the agents you want to use

## Quick Start

### 1. Clone and Install

```bash
# Copy the local-project folder to your machine
cd local-project

# Install dependencies
bun install
```

### 2. Configure Environment

```bash
# Copy the example env file
cp .env.example .env

# Edit .env and add your API keys
```

Required API keys:
- `ANTHROPIC_API_KEY` - [Get from Anthropic Console](https://console.anthropic.com/)
- `OPENAI_API_KEY` - [Get from OpenAI Platform](https://platform.openai.com/api-keys)
- `GOOGLE_API_KEY` - [Get from Google AI Studio](https://aistudio.google.com/app/apikey)

### 3. Run Development Server

```bash
bun dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Build for Production

```bash
# Build Next.js app
bun run build

# Start production server
bun start
```

## Package as Executable

Bun can compile this into a standalone executable:

```bash
# Build the executable
bun run compile

# Run the executable
./multi-agent
```

The executable includes the Bun runtime, so users don't need Bun installed.

## Project Structure

```
local-project/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── api/agent/route.ts  # Agent API endpoint
│   │   ├── globals.css         # Global styles
│   │   ├── layout.tsx          # Root layout
│   │   └── page.tsx            # Main page
│   ├── components/             # React components
│   │   ├── AgentPanel.tsx      # Individual agent panel
│   │   ├── FileDiffViewer.tsx  # Diff visualization
│   │   ├── MessageBubble.tsx   # Chat messages
│   │   ├── PromptInput.tsx     # Multi-modal input
│   │   └── ToolCallInspector.tsx
│   ├── lib/
│   │   ├── agents/             # Agent implementations
│   │   │   ├── claude.ts
│   │   │   ├── codex.ts
│   │   │   ├── gemini.ts
│   │   │   └── types.ts
│   │   ├── bun-sandbox.ts      # Secure code execution
│   │   ├── bun-terminal.ts     # Embedded terminal
│   │   └── utils.ts
│   ├── store/
│   │   └── agentStore.ts       # Zustand state management
│   └── cli.ts                  # CLI entry point
├── .env.example
├── next.config.ts
├── package.json
├── tailwind.config.ts
└── tsconfig.json
```

## Bun-Specific Features

### Embedded Terminal (`src/lib/bun-terminal.ts`)

Provides PTY-like terminal sessions for agents to execute commands:

```typescript
import { createTerminalSession } from "@/lib/bun-terminal";

const session = createTerminalSession({ cwd: "/my/project" });
session.onData((output) => console.log(output));
session.write("ls -la\n");
```

### Sandbox (`src/lib/bun-sandbox.ts`)

Secure code execution for untrusted snippets:

```typescript
import { runInSandbox } from "@/lib/bun-sandbox";

const result = await runInSandbox(
  'console.log("Hello, World!")',
  "typescript",
  { timeout: 5000 }
);
```

## Connecting to Real Agent CLIs

The current implementation uses the SDKs directly. To connect to the actual CLI tools:

### Claude Code (via MCP)

```typescript
// Use the Model Context Protocol client
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
```

### Codex CLI

```typescript
// Run as subprocess
import { spawn } from "bun";
const proc = spawn(["codex", "--json-output", prompt]);
```

### Gemini CLI

```typescript
// Run as subprocess
import { spawn } from "bun";
const proc = spawn(["gemini", "chat", "--output-format=json"]);
```

## License

MIT
