from fastapi import FastAPI, HTTPException

from app.assistant import ShoppingAssistant
from app.item_client import get_items
from app.schemas import ChatRequest, ChatResponse

app = FastAPI(
    title="AI Shopping Assistant Service",
    description="Python FastAPI + LangChain + Gemini shopping assistant",
    version="1.0.0",
)

assistant: ShoppingAssistant | None = None


@app.on_event("startup")
async def startup_event() -> None:
    global assistant
    assistant = ShoppingAssistant()


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "UP"}


@app.post("/api/chat", response_model=ChatResponse)
async def chat(request: ChatRequest) -> ChatResponse:
    if assistant is None:
        raise HTTPException(status_code=500, detail="Assistant is not initialized")

    try:
        items = await get_items()
        reply = await assistant.chat(request.message, items)
        return ChatResponse(reply=reply)

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to generate assistant response: {str(exc)}",
        )