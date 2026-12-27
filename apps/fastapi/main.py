import os
from typing import Literal

from fastapi import FastAPI, HTTPException
from fastapi.responses import StreamingResponse
from openai import AsyncOpenAI
from pydantic import BaseModel, Field

app = FastAPI(title="GPT Chat API", version="1.0.0")
ALLOWED_MODELS = {"gpt-4o-mini", "gpt-4.1-mini", "gpt-4.1"}


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=20_000)


class ChatRequest(BaseModel):
    messages: list[ChatMessage] = Field(min_length=1, max_length=50)
    model: str = "gpt-4o-mini"


@app.get("/")
async def health():
    return {"ok": True, "service": "FastAPI GPT chat"}


@app.post("/api/chat")
async def chat(body: ChatRequest):
    if body.model not in ALLOWED_MODELS:
        raise HTTPException(status_code=400, detail="Unsupported model")
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="OPENAI_API_KEY is not configured")

    client = AsyncOpenAI(api_key=api_key)
    try:
        stream = await client.chat.completions.create(
            model=body.model,
            messages=[
                {"role": "system", "content": "You are a helpful, concise assistant."},
                *[message.model_dump() for message in body.messages],
            ],
            stream=True,
        )
    except Exception as error:
        await client.close()
        raise HTTPException(status_code=502, detail="OpenAI request failed") from error

    async def response_chunks():
        try:
            async for chunk in stream:
                text = chunk.choices[0].delta.content
                if text:
                    yield text
        finally:
            await client.close()

    return StreamingResponse(
        response_chunks(),
        media_type="text/plain",
        headers={"Cache-Control": "no-cache"},
    )
