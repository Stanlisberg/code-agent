import Groq from "groq-sdk";
import type { Agent, FileAttachment, StreamCallbacks } from "./types";

/**
 * Groq Agent
 *
 * This uses the Groq SDK for ultra-fast inference with open-source models.
 * FREE tier with generous rate limits!
 *
 * Environment variables required:
 * - GROQ_API_KEY
 *
 * Free tier limits:
 * - 30 requests per minute
 * - 14,400 requests per day
 * - Very fast inference speed!
 *
 * Get your free API key at: https://console.groq.com
 */
export class GroqAgent implements Agent {
  private client: Groq;

  constructor() {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      throw new Error("GROQ_API_KEY environment variable is required");
    }
    this.client = new Groq({ apiKey });
  }

  async stream(
    prompt: string,
    files: FileAttachment[],
    callbacks: StreamCallbacks,
  ): Promise<void> {
    const messages: Groq.Chat.Completions.ChatCompletionMessageParam[] = [
      {
        role: "system",
        content: `You are an expert AI coding assistant with deep knowledge of software development. 

When asked to perform actions like reading files, writing code, or executing commands, you should:
1. Explain what you would do
2. Provide the exact code or commands needed
3. Show clear examples and diffs when modifying code

Available capabilities you can describe:
- read_file(path): Read file contents
- write_file(path, content): Write to a file
- execute_command(command): Run shell commands
- list_files(path): List directory contents

Always be clear, detailed, and provide actionable code that the user can execute.`,
      },
    ];

    const content: Array<
      | Groq.Chat.Completions.ChatCompletionContentPartText
      | Groq.Chat.Completions.ChatCompletionContentPartImage
    > = [];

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

    const fileContext = files
      .filter((f) => !f.type.startsWith("image/"))
      .map((f) => `File: ${f.name}\n\`\`\`\n${f.content}\n\`\`\``)
      .join("\n\n");

    const textContent = fileContext ? `${fileContext}\n\n${prompt}` : prompt;

    content.push({
      type: "text",
      text: textContent,
    });

    messages.push({ role: "user", content });

    try {
      const stream = await this.client.chat.completions.create({
        model: "llama-3.3-70b-versatile",
        messages,
        stream: true,
        temperature: 0.7,
        max_tokens: 8000,
      });

      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta;

        if (delta?.content) {
          callbacks.onContent(delta.content);
        }
      }
    } catch (error: any) {
      const errorMessage = error?.message || String(error);
      callbacks.onContent(`\n\n⚠️ Error: ${errorMessage}\n\n check api key`);
      throw error;
    }
  }
}
