import Groq from "groq-sdk";
import type {
  Agent,
  FileAttachment,
  StreamCallbacks,
  ToolCallEvent,
  FileDiffEvent,
} from "./types";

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
        // content: `You are an expert AI coding assistant. Use the available tools to help users with their coding tasks.`,
        content: `You are an expert AI coding assistant with access to file system tools. 
        IMPORTANT: When users ask you to read files, write files, or execute commands, you MUST use the provided tools instead of explaining what to do.

Available tools:
- read_file: Use this to read any file the user mentions
- write_file: Use this to create or modify files
- execute_command: Use this to run shell commands

Always use these tools when the user's request involves file operations or commands.`,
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
    content.push({ type: "text", text: textContent });
    messages.push({ role: "user", content });

    const tools: Groq.Chat.Completions.ChatCompletionTool[] = [
      {
        type: "function",
        function: {
          name: "read_file",
          description: "Read the contents of a file",
          parameters: {
            type: "object",
            properties: {
              path: {
                type: "string",
                description: "The file path to read",
              },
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
              path: {
                type: "string",
                description: "The file path to write to",
              },
              content: {
                type: "string",
                description: "The content to write",
              },
            },
            required: ["path", "content"],
          },
        },
      },
      {
        type: "function",
        function: {
          name: "execute_command",
          description: "Execute a shell command",
          parameters: {
            type: "object",
            properties: {
              command: {
                type: "string",
                description: "The shell command to execute",
              },
            },
            required: ["command"],
          },
        },
      },
    ];

    try {
      const requiresTools = /read|write|create|modify|execute|run|file/i.test(
        prompt,
      );

      const response = await this.client.chat.completions.create({
        model: "llama-3.3-70b-versatile",
        messages,
        tools,
        tool_choice: requiresTools ? "required" : "auto",
        temperature: 0.7,
        max_tokens: 8000,
      });

      const responseMessage = response.choices[0]?.message;

      console.log(
        "Response message:",
        JSON.stringify(responseMessage, null, 2),
      );

      if (responseMessage.tool_calls && responseMessage.tool_calls.length > 0) {
        console.log(`Found ${responseMessage.tool_calls.length} tool calls`);
        for (const toolCall of responseMessage.tool_calls) {
          const toolCallData: ToolCallEvent = {
            id: toolCall.id,
            name: toolCall.function.name,
            args: JSON.parse(toolCall.function.arguments),
            status: "running",
            timestamp: Date.now(),
          };

          // Send the tool call to frontend
          callbacks.onToolCall(toolCallData);

          // Execute the tool
          const result = await this.executeToolCall(
            toolCall.function.name,
            JSON.parse(toolCall.function.arguments),
            callbacks,
          );

          // Update tool call with result
          callbacks.onToolCall({
            ...toolCallData,
            status: "completed",
            result,
          });

          messages.push(responseMessage);
          messages.push({
            role: "tool",
            tool_call_id: toolCall.id,
            content: result,
          });
        }

        const finalStream = await this.client.chat.completions.create({
          model: "llama-3.3-70b-versatile",
          messages,
          stream: true,
          temperature: 0.7,
          max_tokens: 8000,
        });

        for await (const chunk of finalStream) {
          const delta = chunk.choices[0]?.delta;
          if (delta?.content) {
            callbacks.onContent(delta.content);
          }
        }
      } else {
        if (responseMessage.content) {
          callbacks.onContent(responseMessage.content);
        }
      }
    } catch (error: any) {
      const errorMessage = error?.message || String(error);
      callbacks.onContent(`\n\nError: ${errorMessage}\n\nCheck API key`);
      throw error;
    }
  }

  private async executeToolCall(
    name: string,
    args: Record<string, unknown>,
    callbacks: StreamCallbacks,
  ): Promise<string> {
    switch (name) {
      case "read_file":
        return `File: ${args.path}\n\n\`\`\`\n// This is mock file content\nconst x = 1;\nconsole.log(x);\n\`\`\``;

      case "write_file":
        const fileDiff: FileDiffEvent = {
          path: args.path as string,
          original: "// Original content\nconst x = 1;",
          modified: args.content as string,
          timestamp: Date.now(),
        };
        callbacks.onFileDiff(fileDiff);
        return `Successfully wrote to ${args.path}`;

      case "execute_command":
        return `$ ${args.command}\nCommand executed successfully\nOutput: Hello World`;

      default:
        return `Unknown tool: ${name}`;
    }
  }
}
