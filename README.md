# Multi-Agent Coding Interface

A unified interface for interacting with multiple AI coding agents: **Groq**, **OpenAI Codex**, and **Meta Llama**.

## Features

-  **Multi-Agent Support**: Submit prompts to Claude, Codex, and Gemini simultaneously
-  **Multi-Modal Input**: Attach images and code files to your prompts
-  **Tool Call Inspection**: See what tools each agent is calling in real-time
-  **File Diff Viewer**: Inspect file changes with syntax-highlighted diffs
-  **Streaming Responses**: Real-time token streaming from all agents
-  **Bun Executable**: Package as a standalone executable

## Prerequisites

- [Bun](https://bun.sh) v1.3.6 
- API keys for the agents you want to use

## Quick Start

### 1. Clone and Install

```bash
# Copy the local-project folder to your machine
cd code-agent

# Install dependencies
bun install
```

### 2. Configure Environment

```bash
# Copy the local env file
cp .env.local

# Edit .env.local and add your API keys
```

Required API keys:
- `OPENROUTER_API_KEY` - [Get from OpenRouter platform](https://openrouter.ai/keys)
- `Groq_API_KEY` - [Get from Groq platform](console.groq.com/keys)
- `OPENAI_API_KEY` - [Get from OpenAI Platform](https://platform.openai.com/api-keys)

### 3. Run Development Server

```bash
bun dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Test with this prompt  on your chat interface

Create a file called demo.txt with content "Hello World", 
then read it back and show me the diff.

### 5. Build for Production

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

### Groq CLI
```typescript
// Run as subprocess
import { spawn } from "bun";
const proc = spawn(["groq", "--json-output", prompt]);
```

### Codex CLI
```typescript
// Run as subprocess
import { spawn } from "bun";
const proc = spawn(["codex", "--json-output", prompt]);
```

### Llama CLI
```typescript
// Run as subprocess
import { spawn } from "bun";
const proc = spawn(["llama", "--json-output", prompt]);
```

