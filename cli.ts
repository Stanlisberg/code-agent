#!/usr/bin/env bun
/**
 * CLI Entry Point for Bun Executable
 *
 * This file is compiled into a standalone executable using:
 * bun build ./src/cli.ts --compile --outfile=multi-agent
 *
 * Features demonstrated:
 * - Bun's embedded terminal (Bun.spawn with stdio)
 * - Bun sandbox for secure code execution
 */

import { spawn } from "bun";

const PORT = process.env.PORT || 3000;

console.log(`
╔══════════════════════════════════════════════════════════════╗
║          Multi-Agent Coding Interface                        ║
║                                                              ║
║  Starting server on http://localhost:${PORT}                   ║
║                                                              ║
║  Agents:                                                     ║
║  • Claude Code (Anthropic)                                   ║
║  • Codex (OpenAI)                                            ║
║  • Gemini CLI (Google)                                       ║
╚══════════════════════════════════════════════════════════════╝
`);

// Check for required API keys
const requiredKeys = [
  "ANTHROPIC_API_KEY",
  "OPENAI_API_KEY",
  "GOOGLE_API_KEY",
];

const missingKeys = requiredKeys.filter((key) => !process.env[key]);
if (missingKeys.length > 0) {
  console.warn(`⚠️  Missing API keys: ${missingKeys.join(", ")}`);
  console.warn("   Some agents may not work without their API keys.\n");
}

// Start the Next.js server using Bun's spawn
const server = spawn({
  cmd: ["bun", "run", "start"],
  cwd: import.meta.dir,
  stdio: ["inherit", "inherit", "inherit"],
  env: {
    ...process.env,
    PORT: String(PORT),
  },
});

// Handle shutdown
process.on("SIGINT", () => {
  console.log("\n\nShutting down...");
  server.kill();
  process.exit(0);
});

await server.exited;
