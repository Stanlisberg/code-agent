// test-api-keys.ts
import "dotenv/config"; // Loads environment variables from .env.local
import { GoogleGenerativeAI } from "@google/generative-ai";

async function testKey() {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    console.error(
      " GEMINI_API_KEY is not set in your environment or .env.local",
    );
    console.error("Add a line like: GEMINI_API_KEY=AIza...");
    process.exit(1);
  }

  console.log("API Key loaded:", apiKey.substring(0, 8) + "...");

  const genAI = new GoogleGenerativeAI(apiKey);

  // Only using the currently supported model for v1beta SDK
  const modelName = "gemini-flash-latest";

  try {
    const model = genAI.getGenerativeModel({ model: modelName });

    const result = await model.generateContent("Say OK");
    console.log(` ${modelName} WORKS`);
    console.log("Response:", result.response.text());
  } catch (err: any) {
    console.error(` ${modelName} FAILED`);
    console.error(err.message);
    console.error(
      "\nTip: Make sure the Generative Language API is enabled for your GCP project.",
    );
  }
}

testKey();

async function listAvailableModels() {
  const key = process.env.GEMINI_API_KEY;
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${key}`);
  const data = await res.json();
  console.log("Available models:", JSON.stringify(data, null, 2));
}

// Call it after your main test function
listAvailableModels();
