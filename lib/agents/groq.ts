// import Groq from "groq-sdk";
// import * as fs from "fs/promises";
// import * as path from "path";
// import { exec } from "child_process";
// import { promisify } from "util";
// import type {
//   Agent,
//   FileAttachment,
//   StreamCallbacks,
//   ToolCallEvent,
//   FileDiffEvent,
// } from "./types";

// const execAsync = promisify(exec);

// export class GroqAgent implements Agent {
//   private client: Groq;
//   private workingDirectory: string;
//   private conversationHistory: Groq.Chat.Completions.ChatCompletionMessageParam[] =
//     [];

//   constructor(workingDirectory?: string) {
//     const apiKey = process.env.GROQ_API_KEY;
//     if (!apiKey) {
//       throw new Error("GROQ_API_KEY environment variable is required");
//     }
//     this.client = new Groq({ apiKey });
//     this.workingDirectory = workingDirectory || process.cwd();
//   }

//   async stream(
//     prompt: string,
//     files: FileAttachment[],
//     callbacks: StreamCallbacks,
//   ): Promise<void> {
//     if (this.conversationHistory.length === 0) {
//       this.conversationHistory.push({
//         role: "system",
//         content: `You are an expert AI coding assistant with access to real file system tools. 

// Available tools:
// - read_file: Read any file from the file system
// - write_file: Create or modify files (creates directories automatically)
// - execute_command: Run shell commands (with security restrictions)
// - list_directory: List files and directories in a given path

// Working directory: ${this.workingDirectory}


// IMPORTANT INSTRUCTIONS:
// 1. When users ask you to perform file operations, use the tools to do it
// 2. After successfully completing a task, RESPOND with a summary - don't keep calling tools
// 3. If a tool call succeeds, move on to the next step or finish
// 4. Don't repeat the same tool call multiple times
// 5. After writing a file, you're DONE - just confirm success

// Example workflow:
// - User: "Create file test.txt with content X"
// - You: Call write_file tool
// - Tool returns: "Successfully wrote..."
// - You: "I've created test.txt with your content" (STOP HERE - don't call more tools)`,
//       });
//     }

//     const content: Array<
//       | Groq.Chat.Completions.ChatCompletionContentPartText
//       | Groq.Chat.Completions.ChatCompletionContentPartImage
//     > = [];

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

//     const fileContext = files
//       .filter((f) => !f.type.startsWith("image/"))
//       .map((f) => `File: ${f.name}\n\`\`\`\n${f.content}\n\`\`\``)
//       .join("\n\n");

//     const textContent = fileContext ? `${fileContext}\n\n${prompt}` : prompt;
//     content.push({ type: "text", text: textContent });

//     //-- Add the user message to conversation history
//     this.conversationHistory.push({ role: "user", content });

//     //-- Defining the tools
//     const tools: Groq.Chat.Completions.ChatCompletionTool[] = [
//       {
//         type: "function",
//         function: {
//           name: "read_file",
//           description: "Read the contents of a file from the file system",
//           parameters: {
//             type: "object",
//             properties: {
//               path: {
//                 type: "string",
//                 description:
//                   "The file path to read (relative to working directory)",
//               },
//             },
//             required: ["path"],
//           },
//         },
//       },
//       {
//         type: "function",
//         function: {
//           name: "write_file",
//           description:
//             "Write content to a file (creates directories if needed)",
//           parameters: {
//             type: "object",
//             properties: {
//               path: {
//                 type: "string",
//                 description: "The file path to write to",
//               },
//               content: {
//                 type: "string",
//                 description: "The content to write",
//               },
//             },
//             required: ["path", "content"],
//           },
//         },
//       },
//       {
//         type: "function",
//         function: {
//           name: "execute_command",
//           description: "Execute a shell command in the working directory",
//           parameters: {
//             type: "object",
//             properties: {
//               command: {
//                 type: "string",
//                 description: "The shell command to execute",
//               },
//             },
//             required: ["command"],
//           },
//         },
//       },
//       {
//         type: "function",
//         function: {
//           name: "list_directory",
//           description: "List files and directories in a given path",
//           parameters: {
//             type: "object",
//             properties: {
//               path: {
//                 type: "string",
//                 description:
//                   "The directory path to list (default: current directory)",
//               },
//             },
//           },
//         },
//       },
//     ];

//     const maxIterations = 10;
//     let iteration = 0;

//     while (iteration < maxIterations) {
//       iteration++;

//       try {
//         const response = await this.client.chat.completions.create({
//           model: "llama-3.3-70b-versatile",
//           messages: this.conversationHistory,
//           tools,
//           tool_choice: "auto",
//           temperature: 0.7,
//           max_tokens: 8000,
//         });

//         const responseMessage = response.choices[0]?.message;

//         if (!responseMessage) {
//           break;
//         }

//         console.log(
//           `[Iteration ${iteration}] Response:`,
//           JSON.stringify(responseMessage, null, 2),
//         );

//         if (
//           responseMessage.tool_calls &&
//           responseMessage.tool_calls.length > 0
//         ) {
//           this.conversationHistory.push(responseMessage);

//           console.log(
//             `[Iteration ${iteration}] Found ${responseMessage.tool_calls.length} tool calls`,
//           );

//           for (const toolCall of responseMessage.tool_calls) {
//             const toolCallData: ToolCallEvent = {
//               id: toolCall.id,
//               name: toolCall.function.name,
//               args: JSON.parse(toolCall.function.arguments),
//               status: "running",
//               timestamp: Date.now(),
//             };

//             callbacks.onToolCall(toolCallData);

//             try {
//               const result = await this.executeToolCall(
//                 toolCall.function.name,
//                 JSON.parse(toolCall.function.arguments),
//                 callbacks,
//               );

//               console.log(`[Tool ${toolCall.function.name}] Success:`, result);
//               callbacks.onToolCall({
//                 ...toolCallData,
//                 status: "completed",
//                 result,
//               });

//               this.conversationHistory.push({
//                 role: "tool",
//                 tool_call_id: toolCall.id,
//                 content: result,
//               });
//             } catch (error: any) {
//               const errorMessage = error?.message || String(error);

//               console.error(
//                 `[Tool ${toolCall.function.name}] Error:`,
//                 errorMessage,
//               );

//               callbacks.onToolCall({
//                 ...toolCallData,
//                 status: "error",
//                 result: errorMessage,
//               });

//               this.conversationHistory.push({
//                 role: "tool",
//                 tool_call_id: toolCall.id,
//                 content: `Error: ${errorMessage}`,
//               });
//             }
//           }

//           continue;
//         }

//         if (responseMessage.content) {
//           this.conversationHistory.push(responseMessage);
//           callbacks.onContent(responseMessage.content);
//         }
//         break;
//       } catch (error: any) {
//         const errorMessage = error?.message || String(error);
//         callbacks.onContent(`\n\nError: ${errorMessage}\n`);
//         throw error;
//       }
//     }

//     if (iteration >= maxIterations) {
//       callbacks.onContent("\n\n[Agent reached maximum iteration limit]");
//     }
//   }

//   private async executeToolCall(
//     name: string,
//     args: Record<string, unknown>,
//     callbacks: StreamCallbacks,
//   ): Promise<string> {
//     switch (name) {
//       case "read_file": {
//         const filePath = path.resolve(
//           this.workingDirectory,
//           args.path as string,
//         );

//         if (!filePath.startsWith(this.workingDirectory)) {
//           throw new Error("Access denied: path outside working directory");
//         }

//         try {
//           const content = await fs.readFile(filePath, "utf-8");
//           return `File: ${args.path}\n\n\`\`\`\n${content}\n\`\`\``;
//         } catch (error: any) {
//           throw new Error(`Failed to read file: ${error.message}`);
//         }
//       }

//       case "write_file": {
//         const filePath = path.resolve(
//           this.workingDirectory,
//           args.path as string,
//         );

//         if (!filePath.startsWith(this.workingDirectory)) {
//           throw new Error("Access denied: path outside working directory");
//         }

//         let originalContent = "";
//         try {
//           originalContent = await fs.readFile(filePath, "utf-8");
//         } catch {}

//         try {
//           // Create directories if needed
//           await fs.mkdir(path.dirname(filePath), { recursive: true });
//           await fs.writeFile(filePath, args.content as string, "utf-8");

//           const fileDiff: FileDiffEvent = {
//             path: args.path as string,
//             original: originalContent,
//             modified: args.content as string,
//             timestamp: Date.now(),
//           };
//           callbacks.onFileDiff(fileDiff);

//           return `Successfully wrote ${(args.content as string).length} bytes to ${args.path}`;
//         } catch (error: any) {
//           throw new Error(`Failed to write file: ${error.message}`);
//         }
//       }

//       case "execute_command": {
//         const command = args.command as string;

//         const dangerousPatterns = [
//           /rm\s+-rf\s+\//,
//           /format\s+/i,
//           /mkfs/,
//           /dd\s+if=/,
//           /:\(\)\{\s*:\|:&\s*\};:/,
//         ];

//         if (dangerousPatterns.some((pattern) => pattern.test(command))) {
//           throw new Error("Command blocked for security reasons");
//         }

//         try {
//           const { stdout, stderr } = await execAsync(command, {
//             cwd: this.workingDirectory,
//             timeout: 30000,
//             maxBuffer: 1024 * 1024,
//           });

//           return `$ ${command}\n${stdout}${stderr ? `\nStderr: ${stderr}` : ""}`.trim();
//         } catch (error: any) {
//           throw new Error(`Command failed: ${error.message}`);
//         }
//       }

//       case "list_directory": {
//         const dirPath = args.path
//           ? path.resolve(this.workingDirectory, args.path as string)
//           : this.workingDirectory;

//         if (!dirPath.startsWith(this.workingDirectory)) {
//           throw new Error("Access denied: path outside working directory");
//         }

//         try {
//           const entries = await fs.readdir(dirPath, { withFileTypes: true });
//           const listing = entries
//             .map(
//               (entry) =>
//                 `${entry.isDirectory() ? "[DIR]" : "[FILE]"} ${entry.name}`,
//             )
//             .join("\n");

//           return `Directory: ${args.path || "."}\n\n${listing}`;
//         } catch (error: any) {
//           throw new Error(`Failed to list directory: ${error.message}`);
//         }
//       }

//       default:
//         throw new Error(`Unknown tool: ${name}`);
//     }
//   }

//   public resetConversation(): void {
//     this.conversationHistory = [];
//   }

//   public getConversationHistory(): Groq.Chat.Completions.ChatCompletionMessageParam[] {
//     return [...this.conversationHistory];
//   }
// }
