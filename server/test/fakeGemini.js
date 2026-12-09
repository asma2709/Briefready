// A tiny fake of the Gemini REST API, used ONLY by the tests.
// It lets us run the real @google/genai SDK code path without a network or API key.
import http from "node:http";

export function startFakeGemini() {
  const state = {
    requests: [], // every request body the server received
    handler: () => ({ text: "{}" }), // test sets this: (body, callNumber) => { text } | { status, error }
  };

  const server = http.createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      let body = {};
      try { body = JSON.parse(raw); } catch { /* ignore */ }
      state.requests.push(body);

      const out = state.handler(body, state.requests.length);
      if (out.status && out.status >= 400) {
        res.writeHead(out.status, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: { code: out.status, message: out.error || "fake error", status: "FAKE" } }));
        return;
      }
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          candidates: [{ content: { role: "model", parts: [{ text: out.text }] }, finishReason: "STOP", index: 0 }],
          usageMetadata: { promptTokenCount: 1, candidatesTokenCount: 1, totalTokenCount: 2 },
        })
      );
    });
  });

  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      resolve({ url: `http://127.0.0.1:${server.address().port}`, state, close: () => server.close() });
    });
  });
}
