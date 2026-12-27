import OpenAI from "openai";
import { NextRequest } from "next/server";

export const runtime = "nodejs";

type IncomingMessage = {
  role: "user" | "assistant";
  content: string;
};

const allowedModels = new Set(["gpt-4o-mini", "gpt-4.1-mini", "gpt-4.1"]);

export async function POST(request: NextRequest) {
  let body: { messages?: IncomingMessage[]; model?: string } | null;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const messages = body?.messages;
  const model = body?.model ?? process.env.OPENAI_MODEL ?? "gpt-4o-mini";
  if (!Array.isArray(messages) || messages.length === 0) {
    return Response.json(
      { error: "Messages must be a non-empty array" },
      { status: 400 },
    );
  }

  const validMessages = messages.every(
    (message) =>
      message &&
      (message.role === "user" || message.role === "assistant") &&
      typeof message.content === "string" &&
      message.content.trim().length > 0 &&
      message.content.length <= 20_000,
  );
  if (!validMessages) {
    return Response.json({ error: "Invalid messages" }, { status: 400 });
  }
  if (messages.length > 50) {
    return Response.json(
      { error: "A maximum of 50 messages is allowed" },
      { status: 400 },
    );
  }
  if (!allowedModels.has(model)) {
    return Response.json({ error: "Unsupported model" }, { status: 400 });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: "OPENAI_API_KEY is not configured" },
      { status: 500 },
    );
  }

  try {
    const openai = new OpenAI({ apiKey });
    const stream = await openai.chat.completions.create({
      model,
      messages: [
        {
          role: "system",
          content: "You are a helpful, concise assistant.",
        },
        ...messages,
      ],
      stream: true,
    });

    const encoder = new TextEncoder();
    return new Response(
      new ReadableStream({
        async start(controller) {
          try {
            for await (const chunk of stream) {
              const text = chunk.choices[0]?.delta?.content;
              if (text) controller.enqueue(encoder.encode(text));
            }
            controller.close();
          } catch (error) {
            controller.error(error);
          }
        },
      }),
      {
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "no-cache",
        },
      },
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "OpenAI request failed";
    return Response.json({ error: message }, { status: 502 });
  }
}
