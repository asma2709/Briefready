import express from "express";
import cors from "cors";
import analyzeRouter from "./routes/analyze.js";
import askRouter from "./routes/ask.js";
import criteriaRouter from "./routes/criteria.js";
import contradictionsRouter from "./routes/contradictions.js";
import { rateLimit } from "./middleware/rateLimit.js";

// Builds the Express app. Kept separate from index.js so tests can start it on any port.
export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.set("trust proxy", 1); // behind Render/Vercel proxies, so req.ip is the real client

  // ---------- CORS ----------
  // CLIENT_URL may hold several origins separated by commas.
  const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
    .split(",")
    .map((o) => o.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        // No Origin header = curl, Postman, server-to-server: allow
        if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
        callback(null, false); // browser will block the response
      },
    })
  );

  app.use(express.json({ limit: "100kb" }));

  // ---------- Basic security headers ----------
  app.use((req, res, next) => {
    res.set("X-Content-Type-Options", "nosniff");
    res.set("Cache-Control", "no-store");
    next();
  });

  // ---------- Routes ----------
  app.get("/api/health", (req, res) => {
    res.json({
      status: "ok",
      service: "BriefReady API",
      aiConfigured: Boolean(process.env.GEMINI_API_KEY),
      time: new Date().toISOString(),
    });
  });

  const limiter = rateLimit({ max: Number(process.env.RATE_LIMIT_PER_MIN) || 20 });
  app.use("/api/analyze", limiter);
  app.use("/api/ask", limiter);
  app.use("/api/criteria", limiter);
  app.use("/api/contradictions", limiter);
  app.use("/api", analyzeRouter);
  app.use("/api", askRouter);
  app.use("/api", criteriaRouter);
  app.use("/api", contradictionsRouter);

  // ---------- Errors ----------
  app.use((req, res) => {
    res.status(404).json({ error: "Route not found" });
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed") {
      return res.status(400).json({ error: "Invalid JSON in request body." });
    }
    if (err.type === "entity.too.large") {
      return res.status(413).json({ error: "Request is too large." });
    }
    if (err.expose) {
      return res.status(err.status).json({ error: err.message }); // safe, intentional message
    }
    console.error("Server error:", err.message); // message only, never request bodies
    res.status(500).json({ error: "Something went wrong on the server." });
  });

  return app;
}
