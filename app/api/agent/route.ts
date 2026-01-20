// import { NextRequest } from "next/server";
// import { ClaudeAgent } from "@/lib/agents/claude";
// import { CodexAgent } from "@/lib/agents/codex";
// import { GeminiAgent } from "@/lib/agents/gemini";

// export async function POST(request: NextRequest) {
//    console.log("========== API ROUTE HIT =========="); // 🔥 ADD THIS FIRST
//   const formData = await request.formData();
//   const prompt = formData.get("prompt") as string;
//   const agentType = formData.get("agent") as "claude" | "codex" | "gemini";
//   const files = formData.getAll("files") as File[];

//   console.log(`🔧 API Route: Received request for ${agentType}`); // 🔥 ADDED
//   console.log(`📝 Prompt:`, prompt); // 🔥 ADDED

//   const encoder = new TextEncoder();
//   const stream = new ReadableStream({
//     async start(controller) {
//       //  const encoded = `data: ${JSON.stringify(data)}\n\n`;
//       //  console.log(`📤 Sending:`, encoded.trim()); // 🔥 ADDED
//       // const send = (data: object) => {
//       //   controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
//       // };

//       const send = (data: object) => {
//         const encoded = `data: ${JSON.stringify(data)}\n\n`;
//         console.log(`📤 Sending:`, encoded.trim()); // 🔥 ADDED
//         controller.enqueue(encoder.encode(encoded));
//       };

//       try {
//         let agent;
//         switch (agentType) {
//           case "claude":
//             console.log(`🤖 Creating Claude agent...`); // 🔥 ADDED
//             agent = new ClaudeAgent();
//             break;
//           case "codex":
//             console.log(`🤖 Creating Codex agent...`); // 🔥 ADDED
//             agent = new CodexAgent();
//             break;
//           case "gemini":
//             console.log(`🤖 Creating Gemini agent...`); // 🔥 ADDED
//             agent = new GeminiAgent();
//             break;
//         }

//         // Process files if any
//         const fileContents = await Promise.all(
//           files.map(async (file) => ({
//             name: file.name,
//             type: file.type,
//             content: file.type.startsWith("image/")
//               ? await fileToBase64(file)
//               : await file.text(),
//           }))
//         );
//         console.log(`🚀 Starting agent stream...`); // 🔥 ADDED

//         // Stream the response
//         // await agent.stream(prompt, fileContents, {
//         //   onContent: (content: string) => 
//         //     send({ type: "content", content })
//         //   ,
//         //   onToolCall: (toolCall: object) => send({ type: "tool_call", toolCall }),
//         //   onFileDiff: (diff: object) => send({ type: "file_diff", diff }),
//         // });

//          await agent.stream(prompt, fileContents, {
//           onContent: (content: string) => {
//             console.log(`📨 Content received:`, content); // 🔥 ADDED
//             send({ type: "content", content });
//           },
//           onToolCall: (toolCall: object) => {
//             console.log(`🔧 Tool call:`, toolCall); // 🔥 ADDED
//             send({ type: "tool_call", toolCall });
//           },
//           onFileDiff: (diff: object) => {
//             console.log(`📄 File diff:`, diff); // 🔥 ADDED
//             send({ type: "file_diff", diff });
//           },
//         });

//         controller.enqueue(encoder.encode("data: [DONE]\n\n"));
//       } catch (error) {
//         send({ type: "error", error: String(error) });
//       } finally {
//         controller.close();
//       }
//     },
//   });

//   return new Response(stream, {
//     headers: {
//       "Content-Type": "text/event-stream",
//       "Cache-Control": "no-cache",
//       Connection: "keep-alive",
//     },
//   });
// }



import { NextRequest } from "next/server";
import { ClaudeAgent } from "@/lib/agents/claude";
import { CodexAgent } from "@/lib/agents/codex";
import { GeminiAgent } from "@/lib/agents/gemini";

export async function POST(request: NextRequest) {
  console.log("========== API ROUTE HIT ==========");
  
  const formData = await request.formData();
  const prompt = formData.get("prompt") as string;
  const agentType = formData.get("agent") as "claude" | "codex" | "gemini";
  const files = formData.getAll("files") as File[];

  console.log(`Received request for ${agentType}`);
  console.log(`Prompt: ${prompt}`);

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: object) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      };

      try {
        let agent;
        switch (agentType) {
          case "claude":
            agent = new ClaudeAgent();
            break;
          case "codex":
            agent = new CodexAgent();
            break;
          case "gemini":
            agent = new GeminiAgent();
            break;
        }

        const fileContents = await Promise.all(
          files.map(async (file) => ({
            name: file.name,
            type: file.type,
            content: file.type.startsWith("image/")
              ? await fileToBase64(file)
              : await file.text(),
          }))
        );

        await agent.stream(prompt, fileContents, {
          onContent: (content: string) => {
            console.log("Content chunk:", content);
            send({ type: "content", content });
          },
          onToolCall: (toolCall: object) => send({ type: "tool_call", toolCall }),
          onFileDiff: (diff: object) => send({ type: "file_diff", diff }),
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















