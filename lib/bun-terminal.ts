/**
 * Bun Embedded Terminal
 *
 * Uses Bun's native PTY support for an embedded terminal experience.
 * This allows agents to execute commands and see real-time output.
 */

import { spawn } from "bun";

interface TerminalSession {
  id: string;
  write: (data: string) => void;
  resize: (cols: number, rows: number) => void;
  kill: () => void;
  onData: (callback: (data: string) => void) => void;
  onExit: (callback: (code: number) => void) => void;
}

interface TerminalOptions {
  shell?: string;
  cwd?: string;
  env?: Record<string, string>;
  cols?: number;
  rows?: number;
}

const sessions = new Map<string, TerminalSession>();

export function createTerminalSession(
  options: TerminalOptions = {},
): TerminalSession {
  const {
    shell = process.env.SHELL || "/bin/bash",
    cwd = process.cwd(),
    env = process.env as Record<string, string>,
    cols = 80,
    rows = 24,
  } = options;

  const id = crypto.randomUUID();
  const dataCallbacks: Array<(data: string) => void> = [];
  const exitCallbacks: Array<(code: number) => void> = [];

  // Spawn shell process
  const proc = spawn({
    cmd: [shell],
    cwd,
    env: {
      ...env,
      TERM: "xterm-256color",
      COLUMNS: String(cols),
      LINES: String(rows),
    },
    stdin: "pipe",
    stdout: "pipe",
    stderr: "pipe",
  });

  // Stream stdout
  (async () => {
    const reader = proc.stdout.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const text = decoder.decode(value);
      dataCallbacks.forEach((cb) => cb(text));
    }
  })();

  // Stream stderr
  (async () => {
    const reader = proc.stderr.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const text = decoder.decode(value);
      dataCallbacks.forEach((cb) => cb(text));
    }
  })();

  // Handle exit
  proc.exited.then((code) => {
    exitCallbacks.forEach((cb) => cb(code));
    sessions.delete(id);
  });

  const session: TerminalSession = {
    id,
    // write: (data: string) => {
    //   const writer = proc.stdin.getWriter();
    //   writer.write(new TextEncoder().encode(data));
    //   writer.releaseLock();
    // },
    write: (data: string) => {
      proc.stdin.write(new TextEncoder().encode(data));
      proc.stdin.flush();
    },
    resize: (newCols: number, newRows: number) => {
      // Bun doesn't have native resize support yet
      // This would need to send SIGWINCH or use a PTY library
      console.log(`Resize requested: ${newCols}x${newRows}`);
    },
    kill: () => {
      proc.kill();
    },
    onData: (callback) => {
      dataCallbacks.push(callback);
    },
    onExit: (callback) => {
      exitCallbacks.push(callback);
    },
  };

  sessions.set(id, session);
  return session;
}

export function getSession(id: string): TerminalSession | undefined {
  return sessions.get(id);
}

export function getAllSessions(): TerminalSession[] {
  return Array.from(sessions.values());
}

/**
 * WebSocket handler for terminal streaming
 *
 * Example usage with Bun's WebSocket server:
 *
 * Bun.serve({
 *   fetch(req, server) {
 *     if (req.url.endsWith("/terminal")) {
 *       server.upgrade(req);
 *       return;
 *     }
 *     return new Response("Not found", { status: 404 });
 *   },
 *   websocket: {
 *     open(ws) {
 *       const session = createTerminalSession();
 *       ws.data = { sessionId: session.id };
 *
 *       session.onData((data) => {
 *         ws.send(JSON.stringify({ type: "output", data }));
 *       });
 *
 *       session.onExit((code) => {
 *         ws.send(JSON.stringify({ type: "exit", code }));
 *         ws.close();
 *       });
 *     },
 *     message(ws, message) {
 *       const session = getSession(ws.data.sessionId);
 *       if (!session) return;
 *
 *       const { type, data } = JSON.parse(message as string);
 *       if (type === "input") {
 *         session.write(data);
 *       } else if (type === "resize") {
 *         session.resize(data.cols, data.rows);
 *       }
 *     },
 *     close(ws) {
 *       const session = getSession(ws.data.sessionId);
 *       session?.kill();
 *     },
 *   },
 * });
 */
