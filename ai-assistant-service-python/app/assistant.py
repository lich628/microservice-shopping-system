import os
from typing import Any

from dotenv import load_dotenv
from langchain_core.prompts import ChatPromptTemplate
from langchain_google_genai import ChatGoogleGenerativeAI

load_dotenv()


def format_items_context(items: list[dict[str, Any]]) -> str:
    """
    Convert item-service JSON into text context for the LLM.
    """
    if not items:
        return "No item-service data is currently available."

    lines = []

    for item in items:
        item_id = item.get("id", "unknown")
        name = item.get("name", "unknown")
        price = item.get("unitPrice", "unknown")
        inventory = item.get("inventory", "unknown")
        metadata = item.get("metadata", {})

        lines.append(
            f"- id: {item_id}, name: {name}, price: {price}, "
            f"inventory: {inventory}, metadata: {metadata}"
        )

    return "\n".join(lines)


class ShoppingAssistant:
    def __init__(self) -> None:
        google_api_key = os.getenv("GOOGLE_API_KEY")
        model_name = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")

        if not google_api_key:
            raise ValueError("GOOGLE_API_KEY is missing. Please set it in .env.")

        self.llm = ChatGoogleGenerativeAI(
            model=model_name,
            google_api_key=google_api_key,
            temperature=0.3,
        )

        self.prompt = ChatPromptTemplate.from_messages(
            [
                (
                    "system",
                    """
You are a helpful AI shopping assistant for an online shopping microservices system.

You can help users:
- browse available products
- compare products
- recommend products
- explain checkout flow
- explain order status
- explain payment and refund flow
- explain inventory behavior

Use the available item data when answering product or recommendation questions.
If item data is not available, say that product data is currently unavailable and still provide general shopping help.

The system architecture:
- item-service manages product metadata and inventory
- order-service creates orders and reduces inventory
- payment-service submits payments, supports idempotency, and publishes payment events
- order status changes from CREATED to PAID after successful payment

Keep answers concise and practical.
                    """,
                ),
                (
                    "human",
                    """
User message:
{message}

Available items from item-service:
{items_context}
                    """,
                ),
            ]
        )

        self.chain = self.prompt | self.llm

    async def chat(self, message: str, items: list[dict[str, Any]]) -> str:
        items_context = format_items_context(items)

        response = await self.chain.ainvoke(
            {
                "message": message,
                "items_context": items_context,
            }
        )

        return response.content