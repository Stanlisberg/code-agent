import { GoogleGenerativeAI } from "@google/generative-ai";
import type { Agent, FileAttachment, StreamCallbacks } from "./types";

/**
 * Google Gemini Agent (Simplified - No Function Calling)
 *
 * This uses the Google Generative AI SDK to connect to Gemini.
 * Completely FREE with generous rate limits!
 * No function calling - just pure text generation.
 *
 * Environment variables required:
 * - GOOGLE_API_KEY
 *
 * Free tier limits:
 * - 15 requests per minute
 * - 1 million tokens per minute
 * - 1,500 requests per day
 */
export class GeminiAgent implements Agent {
  private genAI: GoogleGenerativeAI;

  constructor() {
    const apiKey = process.env.GOOGLE_API_KEY;
    if (!apiKey) {
      throw new Error("GOOGLE_API_KEY environment variable is required");
    }
    this.genAI = new GoogleGenerativeAI(apiKey);
  }

  async stream(
    prompt: string,
    files: FileAttachment[],
    callbacks: StreamCallbacks,
  ): Promise<void> {
    // Initialize model without tools (more reliable on free tier)
    const model = this.genAI.getGenerativeModel({
      model: "gemini-1.5-flash",
      systemInstruction: `You are an expert AI coding assistant with deep knowledge of software development. 

When the user asks you to perform actions like reading files, writing code, or executing commands, you should:
1. Explain what you would do
2. Provide the exact code or commands needed
3. Show clear examples and diffs when modifying code

Available capabilities you can describe:
- read_file(path): Read file contents
- write_file(path, content): Write to a file
- execute_command(command): Run shell commands
- list_files(path): List directory contents

Always be clear, detailed, and provide actionable code that the user can execute.`,
    });

    // Build content parts
    const parts: any[] = [];

    // Add images first
    for (const file of files) {
      if (file.type.startsWith("image/")) {
        parts.push({
          inlineData: {
            mimeType: file.type,
            data: file.content,
          },
        });
      }
    }

    // Add text files as context
    const fileContext = files
      .filter((f) => !f.type.startsWith("image/"))
      .map((f) => `File: ${f.name}\n\`\`\`\n${f.content}\n\`\`\``)
      .join("\n\n");

    // Add text with file context
    const textContent = fileContext ? `${fileContext}\n\n${prompt}` : prompt;

    parts.push({ text: textContent });

    try {
      // Stream the response
      const result = await model.generateContentStream(parts);

      for await (const chunk of result.stream) {
        const chunkText = chunk.text();
        if (chunkText) {
          callbacks.onContent(chunkText);
        }
      }
    } catch (error: any) {
      // Better error handling
      const errorMessage = error?.message || String(error);
      callbacks.onContent(
        `\n\n⚠️ Error: ${errorMessage}\n\nPlease check your API key`,
      );
      throw error;
    }
  }
}
