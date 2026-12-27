# civil-war-ww3

A Next.js chat interface with a secure server-side OpenAI API integration.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
3. Set `OPENAI_API_KEY` in `.env.local`. Optionally set `OPENAI_MODEL`.
4. Start the app:
   ```bash
   npm run dev
   ```
5. Open `http://localhost:3000`.

The API key is only used by the server route in `app/api/chat/route.ts`; it is never sent to the browser.
