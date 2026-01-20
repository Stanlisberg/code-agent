// import { GoogleGenerativeAI } from "@google/generative-ai";
// import type { Agent, FileAttachment, StreamCallbacks } from "./types";

// /**
//  * Gemini CLI Agent
//  *
//  * This uses the Google Generative AI SDK.
//  * For Gemini CLI specifically, you would run it as a subprocess.
//  *
//  * Environment variables required:
//  * - GOOGLE_API_KEY
//  */
// export class GeminiAgent implements Agent {
//   private client: GoogleGenerativeAI;

//   constructor() {
//     this.client = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY || "");
//   }

//   async stream(
//     prompt: string,
//     files: FileAttachment[],
//     callbacks: StreamCallbacks
//   ): Promise<void> {
//     const model = this.client.getGenerativeModel({
//       // model: "gemini-2.0-flash-exp",
//       // model: "gemini-1.5-flash",
//       // model: "gemini-1.5-pro",
//       model: "gemini-pro",
//       systemInstruction: `You are Gemini CLI, an expert coding assistant. You can analyze code, write new code, and help debug issues. When making changes, always show diffs of what you're modifying.`,
//     });

//     // Build content parts
//     const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

//     // Add files
//     for (const file of files) {
//       if (file.type.startsWith("image/")) {
//         parts.push({
//           inlineData: {
//             mimeType: file.type,
//             data: file.content,
//           },
//         });
//       } else {
//         parts.push({
//           text: `File: ${file.name}\n\`\`\`\n${file.content}\n\`\`\``,
//         });
//       }
//     }

//     // Add prompt
//     parts.push({ text: prompt });

//     // Define tools
//     const tools = [
//       {
//         functionDeclarations: [
//           {
//             name: "read_file",
//             description: "Read the contents of a file",
//             parameters: {
//               type: "object" as const,
//               properties: {
//                 path: { type: "string", description: "Path to the file" },
//               },
//               required: ["path"],
//             },
//           },
//           {
//             name: "write_file",
//             description: "Write content to a file",
//             parameters: {
//               type: "object" as const,
//               properties: {
//                 path: { type: "string", description: "Path to the file" },
//                 content: { type: "string", description: "Content to write" },
//               },
//               required: ["path", "content"],
//             },
//           },
//           {
//             name: "run_command",
//             description: "Run a shell command",
//             parameters: {
//               type: "object" as const,
//               properties: {
//                 command: { type: "string", description: "Command to run" },
//               },
//               required: ["command"],
//             },
//           },
//         ],
//       },
//     ];

//     const result = await model.generateContentStream({
//       contents: [{ role: "user", parts }],
//       tools,
//     });

//     for await (const chunk of result.stream) {
//       const text = chunk.text();
//       if (text) {
//         callbacks.onContent(text);
//       }

//       // Check for function calls
//       const functionCalls = chunk.functionCalls();
//       if (functionCalls) {
//         for (const fc of functionCalls) {
//           callbacks.onToolCall({
//             id: crypto.randomUUID(),
//             name: fc.name,
//             args: fc.args as Record<string, unknown>,
//             status: "running",
//             timestamp: Date.now(),
//           });
//         }
//       }
//     }
//   }
// }









import { GoogleGenerativeAI } from "@google/generative-ai";
import type { Agent, FileAttachment, StreamCallbacks } from "./types";

/**
 * Gemini CLI Agent
 *
 * This uses the Google Generative AI SDK.
 * For Gemini CLI specifically, you would run it as a subprocess.
 *
 * Environment variables required:
 * - GOOGLE_API_KEY
 */
export class GeminiAgent implements Agent {
  private client: GoogleGenerativeAI;

  constructor() {
    this.client = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY || "");
  }

  async stream(
    prompt: string,
    files: FileAttachment[],
    callbacks: StreamCallbacks,
  ): Promise<void> {
    // 🔥 CHANGED: Use the correct, stable model name
    const model = this.client.getGenerativeModel({
      // model: "gemini-1.5-flash-latest",
      model: "gemini-1.5-flash",
      systemInstruction: `You are Gemini CLI, an expert coding assistant. You can analyze code, write new code, and help debug issues. When making changes, always show diffs of what you're modifying.`,
    });

    // Build content parts
    const parts: Array<
      { text: string } | { inlineData: { mimeType: string; data: string } }
    > = [];

    // Add files
    for (const file of files) {
      if (file.type.startsWith("image/")) {
        parts.push({
          inlineData: {
            mimeType: file.type,
            data: file.content,
          },
        });
      } else {
        parts.push({
          text: `File: ${file.name}\n\`\`\`\n${file.content}\n\`\`\``,
        });
      }
    }

    // Add prompt
    parts.push({ text: prompt });

    // 🔥 CHANGED: Removed tools - they might be causing issues
    // Generate without tools for now to test basic streaming
    const result = await model.generateContentStream({
      contents: [{ role: "user", parts }],
    });

    for await (const chunk of result.stream) {
      const text = chunk.text();
      if (text) {
        callbacks.onContent(text);
      }
    }
  }
}
