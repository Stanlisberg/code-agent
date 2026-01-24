import OpenAI from "openai";
import type { Agent, FileAttachment, StreamCallbacks } from "./types";

/**
 * OpenRouter Agent (Using OpenAI SDK)
 *
 * OpenRouter provides access to multiple AI models through a unified API.
 * It's compatible with the OpenAI SDK - just change the baseURL!
 *
 * Environment variables required:
 * - OPENAI_API_KEY
 *
 * Features:
 * - Access to Claude, GPT-4, Gemini, Llama, and many more models
 * - Pay-per-use pricing
 * - Model routing and fallbacks
 *
 * Get your API key at: https://openrouter.ai/keys
 */
export class CodexAgent implements Agent {
  private client: OpenAI;

  constructor() {
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      throw new Error("OPENAI_API_KEY environment variable is required");
    }

    this.client = new OpenAI({
      apiKey,
      baseURL: "https://openrouter.ai/api/v1",
      defaultHeaders: {
        "HTTP-Referer": "http://localhost:3000",
        "X-Title": "Multi-Agent Interface",
      },
    });
  }

  async stream(
    prompt: string,
    files: FileAttachment[],
    callbacks: StreamCallbacks,
  ): Promise<void> {
    const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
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
      | OpenAI.Chat.Completions.ChatCompletionContentPartText
      | OpenAI.Chat.Completions.ChatCompletionContentPartImage
    > = [];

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

    // Add text files as context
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
        // model: "anthropic/claude-3.5-sonnet",
        model: "deepseek/deepseek-r1-0528:free",

        messages,
        stream: true,
        temperature: 0.7,
        max_tokens: 4000,
      });

      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta;

        if (delta?.content) {
          callbacks.onContent(delta.content);
        }
      }
    } catch (error: any) {
      const errorMessage = error?.message || String(error);

      // Handle common OpenRouter errors
      if (errorMessage.includes("insufficient credits")) {
        callbacks.onContent(
          `\n\n Error: Insufficient credits in OpenRouter account\n` +
            `Please add credits at: https://openrouter.ai/credits\n\n`,
        );
      } else if (errorMessage.includes("API key")) {
        callbacks.onContent(
          `\n\n Error: Invalid API key\n` +
            `Get your key at: https://openrouter.ai/keys\n\n`,
        );
      } else {
        callbacks.onContent(`\n\n Error: ${errorMessage}\n\n`);
      }

      throw error;
    }
  }
}

// import OpenAI from "openai";
// import type { Agent, FileAttachment, StreamCallbacks } from "./types";

// export class CodexAgent implements Agent {
//   private client: OpenAI;

//   constructor() {
//     this.client = new OpenAI({
//       apiKey: process.env.OPENAI_API_KEY,
//     });
//   }

//   async stream(
//     prompt: string,
//     files: FileAttachment[],
//     callbacks: StreamCallbacks
//   ): Promise<void> {
//     // Build messages with file context
//     const messages: OpenAI.ChatCompletionMessageParam[] = [
//       {
//         role: "system",
//         content: `You are OpenAI Codex, an expert coding assistant. You can analyze code, write new code, and help debug issues. When making changes, always show diffs of what you're modifying.`,
//       },
//     ];

//     // Add files as context
//     const fileContext = files
//       .filter((f) => !f.type.startsWith("image/"))
//       .map((f) => `File: ${f.name}\n\`\`\`\n${f.content}\n\`\`\``)
//       .join("\n\n");

//     // Build user message content
//     const content: OpenAI.ChatCompletionContentPart[] = [];

//     // Add images
//     for (const file of files) {
//       if (file.type.startsWith("image/")) {
//         content.push({
//           type: "image_url",
//           image_url: {
//             url: `data:${file.type};base64,${file.content}`,
//           },
//         });
//       }
//     }

//     // Add text with file context
//     content.push({
//       type: "text",
//       text: fileContext ? `${fileContext}\n\n${prompt}` : prompt,
//     });

//     messages.push({ role: "user", content });

//     // Define functions for tool use
//     const tools: OpenAI.ChatCompletionTool[] = [
//       {
//         type: "function",
//         function: {
//           name: "read_file",
//           description: "Read the contents of a file",
//           parameters: {
//             type: "object",
//             properties: {
//               path: { type: "string", description: "Path to the file" },
//             },
//             required: ["path"],
//           },
//         },
//       },
//       {
//         type: "function",
//         function: {
//           name: "write_file",
//           description: "Write content to a file",
//           parameters: {
//             type: "object",
//             properties: {
//               path: { type: "string", description: "Path to the file" },
//               content: { type: "string", description: "Content to write" },
//             },
//             required: ["path", "content"],
//           },
//         },
//       },
//       {
//         type: "function",
//         function: {
//           name: "run_command",
//           description: "Run a shell command",
//           parameters: {
//             type: "object",
//             properties: {
//               command: { type: "string", description: "Command to run" },
//             },
//             required: ["command"],
//           },
//         },
//       },
//     ];

//     const stream = await this.client.chat.completions.create({
//       // model: "gpt-4o",
//       model: "deepseek/deepseek-r1-0528:free",
//       messages,
//       tools,
//       stream: true,
//     });

//     let currentToolCall: { id: string; name: string; args: string } | null =
//       null;

//     for await (const chunk of stream) {
//       const delta = chunk.choices[0]?.delta;

//       if (delta?.content) {
//         callbacks.onContent(delta.content);
//       }

//       if (delta?.tool_calls) {
//         for (const toolCall of delta.tool_calls) {
//           if (toolCall.function?.name) {
//             currentToolCall = {
//               id: toolCall.id || crypto.randomUUID(),
//               name: toolCall.function.name,
//               args: "",
//             };
//             callbacks.onToolCall({
//               id: currentToolCall.id,
//               name: currentToolCall.name,
//               args: {},
//               status: "running",
//               timestamp: Date.now(),
//             });
//           }

//           if (toolCall.function?.arguments && currentToolCall) {
//             currentToolCall.args += toolCall.function.arguments;
//           }
//         }
//       }
//     }
//   }
// }
