import { NextRequest } from "next/server";
import { CodexAgent } from "@/lib/agents/codex";
// import { GeminiAgent } from "@/lib/agents/gemini";
// import { ClaudeAgent } from "@/lib/agents/claude";
import { OpenRouterByLlamaAgent } from "@/lib/agents/openrouter";
import { GroqAgent } from "@/lib/agents/groq";

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const prompt = formData.get("prompt") as string;
  const agentType = formData.get("agent") as "groq" | "codex" | "llama";
  const files = formData.getAll("files") as File[];

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: object) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      };

      try {
        let agent;
        switch (agentType) {
          case "groq":
            agent = new GroqAgent(process.cwd());
            break;
          case "codex":
            agent = new CodexAgent();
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
        send({ type: "error", error: String(error) });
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
