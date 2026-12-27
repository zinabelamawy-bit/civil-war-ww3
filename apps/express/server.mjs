import express from "express";
import OpenAI from "openai";

const app = express();
const port = Number(process.env.PORT || 3001);
const allowedModels = new Set(["gpt-4o-mini", "gpt-4.1-mini", "gpt-4.1"]);

app.use(express.json({ limit: "1mb" }));

app.get("/", (_request, response) => {
  response.type("html").send(`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Express GPT Chat</title>
<style>body{font:16px system-ui;max-width:760px;margin:40px auto;padding:0 16px;background:#111;color:#eee}#messages{min-height:60vh}p{white-space:pre-wrap;line-height:1.5}.user{color:#9ab8ff}form{display:flex;gap:8px}input{flex:1;padding:12px}button{padding:10px}</style>
<h1>Express GPT Chat</h1><div id="messages"></div>
<form><input aria-label="Message" placeholder="Ask GPT..." required><button>Send</button></form>
<script>
const form=document.querySelector("form"),input=document.querySelector("input"),messages=document.querySelector("#messages");
form.addEventListener("submit",async event=>{event.preventDefault();const text=input.value.trim();if(!text)return;input.value="";const user=document.createElement("p");user.className="user";user.textContent="You: "+text;messages.append(user);const reply=document.createElement("p");reply.textContent="GPT: ";messages.append(reply);try{const response=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:[{role:"user",content:text}]})});if(!response.ok)throw new Error((await response.json()).error||"Request failed");const reader=response.body.getReader(),decoder=new TextDecoder();while(true){const {done,value}=await reader.read();if(done)break;reply.textContent+=decoder.decode(value,{stream:true})}}catch(error){reply.textContent+="Error: "+error.message}});
</script></html>`);
});

app.post("/api/chat", async (request, response) => {
  const { messages, model = process.env.OPENAI_MODEL || "gpt-4o-mini" } = request.body ?? {};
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
    return response.status(400).json({ error: "Invalid messages" });
  }
  if (typeof model !== "string" || !allowedModels.has(model)) {
    return response.status(400).json({ error: "Unsupported model" });
  }
  if (!process.env.OPENAI_API_KEY) {
    return response.status(500).json({ error: "OPENAI_API_KEY is not configured" });
  }

  try {
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const stream = await openai.chat.completions.create({
      model,
      messages: [
        { role: "system", content: "You are a helpful, concise assistant." },
        ...messages,
      ],
      stream: true,
    });
    response.setHeader("Content-Type", "text/plain; charset=utf-8");
    response.setHeader("Cache-Control", "no-cache");
    for await (const chunk of stream) {
      const text = chunk.choices[0]?.delta?.content;
      if (text) response.write(text);
    }
    response.end();
  } catch (error) {
    console.error("OpenAI request failed", error);
    if (!response.headersSent) {
      response.status(502).json({ error: "OpenAI request failed" });
    } else {
      response.destroy(error instanceof Error ? error : undefined);
    }
  }
});

app.listen(port, "127.0.0.1", () => {
  console.log(`Express GPT example listening on http://127.0.0.1:${port}`);
});
