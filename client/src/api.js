import { API_URL } from "./config";

// Shared fetch helper.
// - Always throws an Error whose message is safe to show to the user.
// - Supports cancelling (AbortSignal) and a timeout.
async function postJSON(path, body, { signal, timeoutMs = 70_000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new DOMException("Timed out", "TimeoutError")), timeoutMs);
  if (signal) {
    if (signal.aborted) controller.abort(signal.reason);
    else signal.addEventListener("abort", () => controller.abort(signal.reason), { once: true });
  }

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (err) {
    if (signal?.aborted) {
      const cancelled = new Error("Cancelled", { cause: err });
      cancelled.cancelled = true;
      throw cancelled;
    }
    if (err?.name === "TimeoutError" || controller.signal.reason?.name === "TimeoutError") {
      throw new Error("That took too long. Please try again.", { cause: err });
    }
    throw new Error("Cannot reach the server. Check that the backend is running and the API URL is correct.", { cause: err });
  } finally {
    clearTimeout(timer);
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || "Something went wrong. Please try again.");
  }
  return data;
}

// Sends the client request to the backend. Returns { analysis, meta }.
export function analyzeRequest(requestText, options) {
  return postJSON("/api/analyze", { requestText }, options);
}

// Drafts acceptance criteria for the confirmed requirements. Returns { items, meta }.
// `contradictions` (optional) lists the UNRESOLVED conflicts, so no criterion silently picks a side.
export function generateCriteria({ requestText, analysis, contradictions = [] }, options) {
  return postJSON("/api/criteria", { requestText, analysis, contradictions }, options);
}

// Looks for potential contradictions in the client's request. Returns { items, insufficient, meta }.
export function detectContradictions(requestText, options) {
  return postJSON("/api/contradictions", { requestText }, options);
}

// Asks the project-aware assistant. Returns { answer }.
export function askQuestion({ question, requestText, analysis, history }, options) {
  return postJSON("/api/ask", { question, requestText, analysis, history }, { timeoutMs: 50_000, ...options });
}
