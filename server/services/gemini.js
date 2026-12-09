import { GoogleGenAI } from "@google/genai";
import { AppError } from "../utils/AppError.js";

let client = null;

function getClient() {
  if (!process.env.GEMINI_API_KEY) {
    throw new AppError(500, "The AI service is not configured on the server.");
  }
  if (!client) {
    client = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      // Optional: point the SDK at a proxy or a local test server
      ...(process.env.GEMINI_BASE_URL ? { httpOptions: { baseUrl: process.env.GEMINI_BASE_URL } } : {}),
    });
  }
  return client;
}

export function getModelName() {
  return process.env.GEMINI_MODEL || "gemini-3.5-flash";
}

// Turn low-level API failures into friendly messages.
// We log technical details to the terminal but NEVER the user's request text.
function toAppError(err) {
  const status = err?.status;
  console.error("Gemini error:", err?.name, status, String(err?.message || "").slice(0, 200));

  if (err?.name === "AbortError" || err?.name === "TimeoutError") {
    return new AppError(504, "The AI took too long to respond. Please try again.");
  }
  if (status === 429) {
    return new AppError(429, "The AI service is busy or rate-limited. Wait a minute and try again.");
  }
  if (status === 400 || status === 401 || status === 403 || status === 404) {
    return new AppError(502, "The AI service rejected the request. The server's API key or model may be misconfigured.");
  }
  if (status >= 500) {
    return new AppError(503, "The AI service is temporarily unavailable. Please try again.");
  }
  return new AppError(502, "Could not get a response from the AI service.");
}

// Sends a prompt to Gemini in JSON mode and returns the raw text.
export async function generateJSON({ systemInstruction, userText }) {
  try {
    const response = await getClient().models.generateContent({
      model: getModelName(),
      contents: userText,
      config: {
        systemInstruction,
        responseMimeType: "application/json", // forces JSON output
        temperature: 0.2, // low = more consistent, less "creative"
        abortSignal: AbortSignal.timeout(60_000), // give up after 60 seconds
      },
    });
    return response.text ?? "";
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw toAppError(err);
  }
}

// Like generateJSON, but returns plain text (used for the assistant's answers).
export async function generateText({ systemInstruction, userText }) {
  try {
    const response = await getClient().models.generateContent({
      model: getModelName(),
      contents: userText,
      config: {
        systemInstruction,
        temperature: 0.3,
        abortSignal: AbortSignal.timeout(45_000),
      },
    });
    return (response.text ?? "").trim();
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw toAppError(err);
  }
}