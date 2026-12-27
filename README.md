# GPT Chat integrations

This repository contains four ways to connect an app to the OpenAI API:

| Integration | Location | Start command |
| --- | --- | --- |
| Next.js chat app (full UI) | repository root | `npm run dev` |
| Node.js + Express API and demo UI | `apps/express` | `npm run dev:express` |
| Python + FastAPI streaming API | `apps/fastapi` | see Python setup below |
| Vanilla HTML + Node.js server | `apps/vanilla` | `npm run dev:vanilla` |

## Configure the API key

Create a local environment file and add your OpenAI API key:

```bash
cp .env.example .env.local
```

Set `OPENAI_API_KEY` in `.env.local`. The key stays on the server and is never sent to the browser. All Node examples load environment variables from the shell; export the same values before running them, or use your preferred local environment loader.

The chat examples use `gpt-4o-mini` by default. The main Next.js chat also lets you select `gpt-4.1-mini` or `gpt-4.1`; ensure your OpenAI project has access to the chosen model.

## Run the integrations

Install the JavaScript dependencies once:

```bash
npm install
```

Then start one of the Node/Next.js examples:

```bash
npm run dev           # Next.js full chat at http://localhost:3000
npm run dev:express   # Express demo at http://localhost:3001
npm run dev:vanilla   # Vanilla HTML demo at http://localhost:3002
```

Run the FastAPI service separately:

```bash
cd apps/fastapi
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

The FastAPI health check is `GET /`; send a streaming chat request to `POST /api/chat` with JSON such as:

```json
{
  "model": "gpt-4o-mini",
  "messages": [{ "role": "user", "content": "Hello!" }]
}
```

## Main chat features

- Streaming assistant replies
- Browser-local saved chat history, with new-chat and delete controls
- Per-chat model selection and a remembered default model
- Basic safe Markdown rendering for headings, lists, emphasis, links, and fenced code
- Server-side message, message-count, and model validation

Chat history is stored in the browser's local storage; it is not synchronized across devices.

## Production note

These are starter examples, not production-ready public services. Before exposing any endpoint publicly, add authentication, per-user rate limits and quotas, request logging that does not record secrets, and appropriate abuse protections. Keep API keys in server-side secret storage and never commit `.env.local`.
