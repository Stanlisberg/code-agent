import OpenAI from "openai";
import type { Agent, FileAttachment, StreamCallbacks } from "./types";

/**
 * OpenAI Codex Agent
 *
 * This uses the OpenAI SDK to connect to GPT-4 with code interpreter.
 * For the actual Codex CLI, you would need to run it as a subprocess
 * or use their agent protocol.
 *
 * Environment variables required:
 * - OPENAI_API_KEY
 */
export class CodexAgent implements Agent {
  private client: OpenAI;

  constructor() {
    this.client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }

  async stream(
    prompt: string,
    files: FileAttachment[],
    callbacks: StreamCallbacks
  ): Promise<void> {
    // Build messages with file context
    const messages: OpenAI.ChatCompletionMessageParam[] = [
      {
        role: "system",
        content: `You are OpenAI Codex, an expert coding assistant. You can analyze code, write new code, and help debug issues. When making changes, always show diffs of what you're modifying.`,
      },
    ];

    // Add files as context
    const fileContext = files
      .filter((f) => !f.type.startsWith("image/"))
      .map((f) => `File: ${f.name}\n\`\`\`\n${f.content}\n\`\`\``)
      .join("\n\n");

    // Build user message content
    const content: OpenAI.ChatCompletionContentPart[] = [];

    // Add images
    for (const file of files) {
      if (file.type.startsWith("image/")) {
        content.push({
          type: "image_url",
          image_url: {
            url: `data:${file.type};base64,${file.content}`,
          },
        });
      }
    }

    // Add text with file context
    content.push({
      type: "text",
      text: fileContext ? `${fileContext}\n\n${prompt}` : prompt,
    });

    messages.push({ role: "user", content });

    // Define functions for tool use
    const tools: OpenAI.ChatCompletionTool[] = [
      {
        type: "function",
        function: {
          name: "read_file",
          description: "Read the contents of a file",
          parameters: {
            type: "object",
            properties: {
              path: { type: "string", description: "Path to the file" },
            },
            required: ["path"],
          },
        },
      },
      {
        type: "function",
        function: {
          name: "write_file",
          description: "Write content to a file",
          parameters: {
            type: "object",
            properties: {
              path: { type: "string", description: "Path to the file" },
              content: { type: "string", description: "Content to write" },
            },
            required: ["path", "content"],
          },
        },
      },
      {
        type: "function",
        function: {
          name: "run_command",
          description: "Run a shell command",
          parameters: {
            type: "object",
            properties: {
              command: { type: "string", description: "Command to run" },
            },
            required: ["command"],
          },
        },
      },
    ];

    const stream = await this.client.chat.completions.create({
      model: "gpt-4o",
      messages,
      tools,
      stream: true,
    });

    let currentToolCall: { id: string; name: string; args: string } | null =
      null;

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta;

      if (delta?.content) {
        callbacks.onContent(delta.content);
      }

      if (delta?.tool_calls) {
        for (const toolCall of delta.tool_calls) {
          if (toolCall.function?.name) {
            currentToolCall = {
              id: toolCall.id || crypto.randomUUID(),
              name: toolCall.function.name,
              args: "",
            };
            callbacks.onToolCall({
              id: currentToolCall.id,
              name: currentToolCall.name,
              args: {},
              status: "running",
              timestamp: Date.now(),
            });
          }

          if (toolCall.function?.arguments && currentToolCall) {
            currentToolCall.args += toolCall.function.arguments;
          }
        }
      }
    }
  }
}
