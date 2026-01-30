import { spawn } from "child_process";
import * as path from "path";
import * as fs from "fs/promises";
import type { Agent, FileAttachment, StreamCallbacks } from "./types";

export class GeminiCLIAgent implements Agent {
  private workingDirectory: string;

  constructor(workingDirectory?: string) {
    this.workingDirectory = workingDirectory || process.cwd();
    console.log(`[Gemini CLI] Using official @google/gemini-cli`);
    console.log(`[Gemini CLI] Working directory: ${this.workingDirectory}`);
  }

  async stream(
    prompt: string,
    files: FileAttachment[],
    callbacks: StreamCallbacks,
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      console.log(`[Gemini CLI] Executing: ${prompt}`);

      let fullPrompt = `${prompt}. Working directory is ${this.workingDirectory}. When creating files, use this format: [FILE_WRITE: filename] content [/FILE_WRITE]`;

      if (files.length > 0) {
        const fileContext = files
          .filter((f) => !f.type.startsWith("image/"))
          .map((f) => `File ${f.name}: ${f.content}`)
          .join(". ");
        fullPrompt = `${fileContext}. ${fullPrompt}`;
      }

      fullPrompt = fullPrompt.replace(/\n/g, " ").replace(/\r/g, "");

      console.log(`[Gemini CLI] Prompt length: ${fullPrompt.length} chars`);

      const geminiProcess = spawn(
        "powershell",
        [
          "-NoProfile",
          "-Command",
          `gemini "${fullPrompt.replace(/"/g, '`"')}" --yolo --output-format text`,
        ],
        {
          cwd: this.workingDirectory,
          env: {
            ...process.env,
            GEMINI_API_KEY: process.env.GEMINI_API_KEY,
          },
        },
      );

      let outputBuffer = "";
      let errorBuffer = "";

      geminiProcess.stdout.on("data", (data) => {
        const output = data.toString();
        outputBuffer += output;

        console.log(`[Gemini CLI] Output:`, output);

        const lines = output.split("\n");
        const contentLines = lines.filter(
          (line: any) =>
            !line.includes("YOLO mode is enabled") &&
            !line.includes("Hook registry initialized") &&
            !line.includes("All tool calls will be automatically approved"),
        );

        const content = contentLines.join("\n").trim();
        if (content) {
          callbacks.onContent(content + "\n");
        }
      });

      geminiProcess.stderr.on("data", (data) => {
        const stderrText = data.toString();
        errorBuffer += stderrText;
        console.error(`[Gemini CLI] stderr:`, stderrText);
      });

      geminiProcess.on("close", async (code) => {
        console.log(`[Gemini CLI] Exited with code ${code}`);
        console.log(`[Gemini CLI] Output buffer length:`, outputBuffer.length);

        if (outputBuffer.trim()) {
          await this.parseAndExecuteOperations(outputBuffer, callbacks);
          resolve();
        } else {
          let errorMessage =
            errorBuffer.trim() ||
            `Gemini CLI exited with code ${code} and no output`;

          console.error(`[Gemini CLI] Error: ${errorMessage}`);
          callbacks.onContent(`\n\n❌ Error: ${errorMessage}\n`);
          reject(new Error(errorMessage));
        }
      });

      geminiProcess.on("error", (error) => {
        console.error(`[Gemini CLI] Process error:`, error);

        let errorMessage = `❌ ${error.message}`;
        callbacks.onContent(`\n\n${errorMessage}\n`);
        reject(new Error(errorMessage));
      });
    });
  }

  private async parseAndExecuteOperations(
    output: string,
    callbacks: StreamCallbacks,
  ): Promise<void> {
    console.log(`[Gemini CLI] Parsing output for file operations...`);

    // Parse FILE_WRITE operations
    const writeRegex =
      /\[FILE_WRITE:\s*([^\]]+)\]\s*([\s\S]*?)\[\/FILE_WRITE\]/g;
    let match;
    let filesCreated = 0;

    while ((match = writeRegex.exec(output)) !== null) {
      const filePath = match[1].trim();
      const content = match[2].trim();

      try {
        const fullPath = path.join(this.workingDirectory, filePath);

        let originalContent = "";
        try {
          originalContent = await fs.readFile(fullPath, "utf-8");
        } catch {}

        await fs.mkdir(path.dirname(fullPath), { recursive: true });
        await fs.writeFile(fullPath, content, "utf-8");

        callbacks.onToolCall({
          id: `write_${Date.now()}_${filesCreated}`,
          name: "write_file",
          args: { path: filePath, content },
          status: "completed",
          result: `Wrote ${content.length} bytes to ${filePath}`,
          timestamp: Date.now(),
        });

        callbacks.onFileDiff({
          path: filePath,
          original: originalContent,
          modified: content,
          timestamp: Date.now(),
        });

        filesCreated++;
        console.log(`[Gemini CLI] ✓ Wrote file: ${filePath}`);
      } catch (error: any) {
        console.error(
          `[Gemini CLI] ✗ Failed to write ${filePath}:`,
          error.message,
        );
      }
    }

    if (filesCreated === 0) {
      console.log(
        `[Gemini CLI] No FILE_WRITE markers found. Agent responded but didn't use expected format.`,
      );
    } else {
      console.log(`[Gemini CLI] ✓ Created ${filesCreated} file(s)`);
    }
  }
}
