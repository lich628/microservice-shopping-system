import os
from typing import Any

import httpx
from dotenv import load_dotenv

load_dotenv()

ITEM_SERVICE_URL = os.getenv("ITEM_SERVICE_URL", "http://localhost:8082")


async def get_items() -> list[dict[str, Any]]:
    """
    Call item-service to get all available items.
    If item-service is down, return an empty list instead of crashing.
    """
    url = f"{ITEM_SERVICE_URL}/api/items"

    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            response = await client.get(url)
            response.raise_for_status()
            data = response.json()

            if isinstance(data, list):
                return data

            return []

    except Exception:
        return []