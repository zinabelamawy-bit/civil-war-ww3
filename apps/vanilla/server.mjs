import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import OpenAI from "openai";

const host = "127.0.0.1";
const port = Number(process.env.PORT || 3002);
const pagePath = fileURLToPath(new URL("./index.html", import.meta.url));
const allowedModels = new Set(["gpt-4o-mini", "gpt-4.1-mini", "gpt-4.1"]);

async function readJson(request) {
  let raw = "";
  for await (const chunk of request) {
    raw += chunk;
    if (raw.length > 1_000_000) throw new Error("Request body is too large");
  }
  return JSON.parse(raw);
}

const server = createServer(async (request, response) => {
  if (request.method === "GET" && request.url === "/") {
    response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    response.end(await readFile(pagePath));
    return;
  }
  if (request.method !== "POST" || request.url !== "/api/chat") {
    response.writeHead(404, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ error: "Not found" }));
    return;
  }

  try {
    const { messages, model = process.env.OPENAI_MODEL || "gpt-4o-mini" } =
      await readJson(request);
    if (
      !Array.isArray(messages) ||
      messages.length < 1 ||
      messages.length > 50 ||
      !messages.every(
        (message) =>
          message &&
          (message.role === "user" || message.role === "assistant") &&
          typeof message.content === "string" &&
          message.content.trim().length > 0 &&
          message.content.length <= 20_000,
      )
    ) {
      response.writeHead(400, { "Content-Type": "application/json" });
      response.end(JSON.stringify({ error: "Invalid messages" }));
      return;
    }
    if (typeof model !== "string" || !allowedModels.has(model)) {
      response.writeHead(400, { "Content-Type": "application/json" });
      response.end(JSON.stringify({ error: "Unsupported model" }));
      return;
    }
    if (!process.env.OPENAI_API_KEY) {
      response.writeHead(500, { "Content-Type": "application/json" });
      response.end(JSON.stringify({ error: "OPENAI_API_KEY is not configured" }));
      return;
    }

    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const stream = await openai.chat.completions.create({
      model,
      messages: [
        { role: "system", content: "You are a helpful, concise assistant." },
        ...messages,
      ],
      stream: true,
    });
    response.writeHead(200, {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache",
    });
    for await (const chunk of stream) {
      const text = chunk.choices[0]?.delta?.content;
      if (text) response.write(text);
    }
    response.end();
  } catch (error) {
    console.error("Chat request failed", error);
    if (!response.headersSent) {
      const status = error instanceof SyntaxError ? 400 : 502;
      response.writeHead(status, { "Content-Type": "application/json" });
      response.end(
        JSON.stringify({
          error: status === 400 ? "Invalid JSON body" : "OpenAI request failed",
        }),
      );
    } else {
      response.destroy(error instanceof Error ? error : undefined);
    }
  }
});

server.listen(port, host, () => {
  console.log(`Vanilla Node example listening on http://${host}:${port}`);
});
