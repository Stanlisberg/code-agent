import { NextRequest } from "next/server";
import { OpenRouterByLlamaAgent } from "@/lib/agents/openrouter";
import { GroqAgent } from "@/lib/agents/groq";
import { tmpdir } from "os";
import { join } from "path";
import { mkdir } from "fs/promises";
import { GeminiCLIAgent } from "@/lib/agents/gemini";



function getErrorMessage(error: any): string {
  const errorString = String(error);
  
  // Gemini quota errors
  if (errorString.includes("quota") || errorString.includes("429")) {
    return "Rate limit exceeded. Please wait a few minutes before trying again.";
  }
  
  // Authentication errors
  if (errorString.includes("401") || errorString.includes("authentication")) {
    return "Invalid API key. Please check your configuration.";
  }
  
  // Network errors
  if (errorString.includes("ECONNREFUSED") || errorString.includes("fetch")) {
    return "Unable to connect to the AI service. Please check your internet connection.";
  }
  
  // Extract the main error message if it's a structured error
  if (error?.message) {
    // If the message contains the verbose error, try to extract just the key part
    const message = error.message;
    
    // Extract just the first sentence or line
    const firstLine = message.split('\n')[0];
    const firstSentence = firstLine.split('.')[0] + '.';
    

    if (firstSentence.length > 150) {
      if (message.includes("quota")) return "Rate limit exceeded.";
      if (message.includes("401")) return "Invalid API key.";
      return "An error occurred while processing your request.";
    }
    
    return firstSentence;
  }
  
  return "An error occurred. Please try again.";
}

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const prompt = formData.get("prompt") as string;
  const agentType = formData.get("agent") as "groq" | "gemini" | "llama";
  const files = formData.getAll("files") as File[];

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: object) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      };

      try {
        let workDir: string;

        if (process.env.AGENT_WORK_DIR) {
          workDir = process.env.AGENT_WORK_DIR;
        } else if (
          process.env.VERCEL ||
          process.cwd().startsWith("/var/task")
        ) {
          workDir = join(tmpdir(), "agent-workspace", Date.now().toString());
        } else {
          workDir = join(process.cwd(), "agent-workspace");
        }

        console.log(`[Route] Working directory: ${workDir}`);
        console.log(`[Route] Current directory: ${process.cwd()}`);

        await mkdir(workDir, { recursive: true });

        console.log(`[Agent] Using working directory: ${workDir}`);

        let agent;
        switch (agentType) {
          case "groq":
            // agent = new GroqAgent(process.cwd());
            agent = new GroqAgent(workDir);
            break;
          case "gemini":
            agent = new GeminiCLIAgent(workDir);
            break;
          case "llama":
            agent = new OpenRouterByLlamaAgent();
            break;
        }

        const fileContents = await Promise.all(
          files.map(async (file) => ({
            name: file.name,
            type: file.type,
            content: file.type.startsWith("image/")
              ? await fileToBase64(file)
              : await file.text(),
          })),
        );

        await agent.stream(prompt, fileContents, {
          onContent: (content: string) => {
            console.log("Content chunk:", content);
            send({ type: "content", content });
          },
          onToolCall: (toolCall: object) => {
            console.log("Tool call:", toolCall);
            send({ type: "tool_call", toolCall });
          },

          onFileDiff: (diff: object) => {
            console.log("File diff:", diff);
            send({ type: "file_diff", diff });
          },
        });

        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
      } catch (error) {
        console.error("Agent error:", error);
         const cleanError = getErrorMessage(error);
        // send({ type: "error", error: String(error) });
         send({ type: "error", error: cleanError });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}

async function fileToBase64(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  return Buffer.from(buffer).toString("base64");
}
