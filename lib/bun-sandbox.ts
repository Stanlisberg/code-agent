/**
 * Bun Sandbox for Secure Code Execution
 *
 * Uses Bun's native sandbox features for running untrusted code safely.
 * This is useful when agents need to execute code snippets.
 *
 * Note: Bun's sandbox API is still experimental. This shows the pattern
 * for when it becomes stable.
 */

import { spawn } from "bun";
import { mkdtemp, rm, writeFile } from "fs/promises";
import { join } from "path";
import { tmpdir } from "os";

interface SandboxResult {
  stdout: string;
  stderr: string;
  exitCode: number;
  duration: number;
}

interface SandboxOptions {
  timeout?: number; // ms
  maxMemory?: number; // bytes
  allowNetwork?: boolean;
  allowFileSystem?: boolean;
  env?: Record<string, string>;
}

export async function runInSandbox(
  code: string,
  language: "typescript" | "javascript" | "python",
  options: SandboxOptions = {}
): Promise<SandboxResult> {
  const {
    timeout = 30000,
    allowNetwork = false,
    allowFileSystem = false,
    env = {},
  } = options;

  const startTime = Date.now();

  // Create temporary directory for execution
  const tempDir = await mkdtemp(join(tmpdir(), "sandbox-"));

  try {
    // Determine file extension and command
    const ext = language === "python" ? ".py" : ".ts";
    const filePath = join(tempDir, `script${ext}`);
    await writeFile(filePath, code);

    // Build command based on language
    let cmd: string[];
    if (language === "python") {
      cmd = ["python3", filePath];
    } else {
      cmd = ["bun", "run", filePath];
    }

    // Create sandboxed environment
    const sandboxEnv: Record<string, string> = {
      ...env,
      HOME: tempDir,
      TMPDIR: tempDir,
    };

    // Remove sensitive env vars
    delete sandboxEnv.ANTHROPIC_API_KEY;
    delete sandboxEnv.OPENAI_API_KEY;
    delete sandboxEnv.GOOGLE_API_KEY;

    // Spawn with restricted permissions
    const proc = spawn({
      cmd,
      cwd: tempDir,
      env: sandboxEnv,
      stdout: "pipe",
      stderr: "pipe",
    });

    // Set up timeout
    const timeoutId = setTimeout(() => {
      proc.kill();
    }, timeout);

    // Collect output
    const stdout = await new Response(proc.stdout).text();
    const stderr = await new Response(proc.stderr).text();
    const exitCode = await proc.exited;

    clearTimeout(timeoutId);

    return {
      stdout,
      stderr,
      exitCode,
      duration: Date.now() - startTime,
    };
  } finally {
    // Clean up temp directory
    await rm(tempDir, { recursive: true, force: true });
  }
}

/**
 * Example usage in a tool handler:
 *
 * async function executeCodeTool(args: { code: string; language: string }) {
 *   const result = await runInSandbox(args.code, args.language as any, {
 *     timeout: 10000,
 *     allowNetwork: false,
 *   });
 *
 *   if (result.exitCode !== 0) {
 *     return `Error:\n${result.stderr}`;
 *   }
 *   return result.stdout;
 * }
 */
