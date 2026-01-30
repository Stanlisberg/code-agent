// import Anthropic from "@anthropic-ai/sdk";
// import type { Agent, FileAttachment, StreamCallbacks } from "./types";

// /**
//  * Claude Code Agent
//  *
//  * This connects to Claude using the Anthropic SDK.
//  * For Claude Code CLI specifically, you would use the MCP (Model Context Protocol)
//  * or run the claude-code CLI as a subprocess.
//  *
//  * Environment variables required:
//  * - ANTHROPIC_API_KEY
//  */
// export class ClaudeAgent implements Agent {
//   private client: Anthropic;

//   constructor() {
//     this.client = new Anthropic({
//       apiKey: process.env.ANTHROPIC_API_KEY,
//     });
//   }

//   async stream(
//     prompt: string,
//     files: FileAttachment[],
//     callbacks: StreamCallbacks
//   ): Promise<void> {
//     // Build message content with files
//     const content: Anthropic.MessageCreateParams["messages"][0]["content"] = [];

//     // Add image files
//     for (const file of files) {
//       if (file.type.startsWith("image/")) {
//         content.push({
//           type: "image",
//           source: {
//             type: "base64",
//             media_type: file.type as
//               | "image/jpeg"
//               | "image/png"
//               | "image/gif"
//               | "image/webp",
//             data: file.content,
//           },
//         });
//       } else {
//         // Add text files as context
//         content.push({
//           type: "text",
//           text: `File: ${file.name}\n\`\`\`\n${file.content}\n\`\`\``,
//         });
//       }
//     }

//     content.push({ type: "text", text: prompt });

//     // Define tools for file operations
//     const tools: Anthropic.Tool[] = [
//       {
//         name: "read_file",
//         description: "Read the contents of a file",
//         input_schema: {
//           type: "object" as const,
//           properties: {
//             path: { type: "string", description: "Path to the file" },
//           },
//           required: ["path"],
//         },
//       },
//       {
//         name: "write_file",
//         description: "Write content to a file",
//         input_schema: {
//           type: "object" as const,
//           properties: {
//             path: { type: "string", description: "Path to the file" },
//             content: { type: "string", description: "Content to write" },
//           },
//           required: ["path", "content"],
//         },
//       },
//       {
//         name: "run_command",
//         description: "Run a shell command",
//         input_schema: {
//           type: "object" as const,
//           properties: {
//             command: { type: "string", description: "Command to run" },
//           },
//           required: ["command"],
//         },
//       },
//     ];

//     const stream = this.client.messages.stream({
//       model: "claude-sonnet-4-20250514",
//       max_tokens: 8192,
//       tools,
//       messages: [{ role: "user", content }],
//       system: `You are Claude Code, an expert coding assistant. You can read files, write files, and run commands to help users with their coding tasks. When making changes to files, always show the full diff of what you're changing.`,
//     });

//     for await (const event of stream) {
//       if (
//         event.type === "content_block_delta" &&
//         event.delta.type === "text_delta"
//       ) {
//         callbacks.onContent(event.delta.text);
//       }

//       if (
//         event.type === "content_block_start" &&
//         event.content_block.type === "tool_use"
//       ) {
//         callbacks.onToolCall({
//           id: event.content_block.id,
//           name: event.content_block.name,
//           args: {},
//           status: "running",
//           timestamp: Date.now(),
//         });
//       }
//     }
//   }
// }
