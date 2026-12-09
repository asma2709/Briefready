import "dotenv/config";
import { createApp } from "./app.js";

const PORT = process.env.PORT || 5000;

if (!process.env.GEMINI_API_KEY) {
  console.warn("⚠  GEMINI_API_KEY is not set. Add it to server/.env, otherwise AI requests will fail.");
}

createApp().listen(PORT, () => {
  console.log(`BriefReady API running on http://localhost:${PORT}`);
});
