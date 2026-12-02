"""
app.py
FastAPI backend for Aria Market AI Store & Support Copilot.

Endpoints:
    GET  /health        - Service and model health status
    POST /chat          - Send customer question through Aria's AI workflow
    GET  /api/products  - Catalog of products for Aria Market
    GET  /api/orders    - Existing order records
    GET  /              - Aria Market frontend interface
"""

from __future__ import annotations

import asyncio
import logging
import os
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, field_validator

from crew import SupportCrewError, is_groq_configured, run_support_crew
from tools import _read_knowledge_base, get_all_products, place_cart_orders_record

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

FRONTEND_DIR = BASE_DIR / "frontend"
APP_VERSION = "2.0.0"
DEFAULT_MODEL = "groq/llama-3.3-70b-versatile"
DEBUG = os.getenv("DEBUG", "false").strip().lower() in {"1", "true", "yes", "on"}
CREW_TIMEOUT_SECONDS = float(os.getenv("CREW_TIMEOUT_SECONDS", "120"))

logging.basicConfig(
    level=logging.DEBUG if DEBUG else logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("support_api")


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------

class ChatRequest(BaseModel):
    message: str = Field(
        ...,
        min_length=1,
        max_length=2000,
        description="The customer's question or command.",
        examples=["Where is my order ORD1001?"],
    )

    @field_validator("message")
    @classmethod
    def strip_and_reject_blank(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Message cannot be blank.")
        return cleaned


class ChatResponse(BaseModel):
    answer: str = Field(..., description="Customer-facing response formatted in Markdown.")


class HealthResponse(BaseModel):
    status: str
    version: str
    model: str
    groq_configured: bool


class ErrorResponse(BaseModel):
    detail: str


class CartCheckoutItem(BaseModel):
    product_id: str = Field("", max_length=64)
    product_name: str = Field("", max_length=200)
    quantity: int = Field(1, ge=1, le=99)


class CartCheckoutRequest(BaseModel):
    items: list[CartCheckoutItem] = Field(..., min_length=1, max_length=30)
    delivery_address: str = Field(..., min_length=3, max_length=300)
    customer_name: str = Field("Valued Customer", max_length=120)

    @field_validator("delivery_address")
    @classmethod
    def clean_address(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 3:
            raise ValueError("Please enter a valid delivery address.")
        return cleaned


class CartCheckoutResponse(BaseModel):
    status: str
    orders: list[dict[str, Any]]
    total_amount: float
    delivery_address: str
    customer_name: str
    message: str


# ---------------------------------------------------------------------------
# Application
# ---------------------------------------------------------------------------

app = FastAPI(
    title="Aria Market AI Store & Support Copilot",
    version=APP_VERSION,
    description="Aria Market intelligent e-commerce copilot powered by CrewAI and Groq.",
)


def _allowed_origins() -> list[str]:
    raw = os.getenv("CORS_ORIGINS", "*")
    if raw.strip() == "*":
        return ["*"]
    return [origin.strip() for origin in raw.split(",") if origin.strip()]


app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins(),
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    logger.exception("Unhandled error on %s %s", request.method, request.url.path)
    return JSONResponse(
        status_code=500,
        content={"detail": "An unexpected server error occurred. Please try again later."},
    )


@app.get("/health", response_model=HealthResponse, tags=["system"])
async def health() -> HealthResponse:
    """Report that the API is running, which model is configured, and Groq status."""
    return HealthResponse(
        status="ok",
        version=APP_VERSION,
        model=os.getenv("MODEL_NAME", DEFAULT_MODEL),
        groq_configured=is_groq_configured(),
    )


@app.get("/api/products", tags=["store"])
async def get_products() -> list[dict[str, Any]]:
    """Return all products in the Aria Market catalog."""
    return get_all_products()


@app.get("/api/orders", tags=["store"])
async def get_orders() -> list[dict[str, Any]]:
    """Return existing orders for order tracking."""
    return _read_knowledge_base().get("orders", [])


@app.post(
    "/api/checkout",
    response_model=CartCheckoutResponse,
    responses={
        400: {"model": ErrorResponse, "description": "Invalid checkout request."},
        409: {"model": ErrorResponse, "description": "Insufficient product stock."},
    },
    tags=["store"],
)
async def checkout_cart(payload: CartCheckoutRequest) -> CartCheckoutResponse:
    """Place simulated orders for items in the customer's cart."""
    result = place_cart_orders_record(
        items=[item.model_dump() for item in payload.items],
        delivery_address=payload.delivery_address,
        customer_name=payload.customer_name,
    )
    status = result.get("status")
    if status == "out_of_stock":
        raise HTTPException(status_code=409, detail=result.get("message", "Insufficient stock."))
    if status != "confirmed":
        raise HTTPException(status_code=400, detail=result.get("message", "Could not complete checkout."))
    return CartCheckoutResponse(**result)


@app.post(
    "/chat",
    response_model=ChatResponse,
    responses={
        400: {"model": ErrorResponse, "description": "Invalid message content."},
        422: {"description": "Request body failed validation."},
        503: {"model": ErrorResponse, "description": "The support assistant is unavailable."},
        504: {"model": ErrorResponse, "description": "The assistant took too long to respond."},
    },
    tags=["support"],
)
async def chat(payload: ChatRequest) -> ChatResponse:
    """Send a customer message through Aria's AI workflow."""
    logger.info("Chat request received (%d characters)", len(payload.message))

    try:
        # Run CrewAI synchronously in a worker thread to keep FastAPI event loop free
        answer = await asyncio.wait_for(
            asyncio.to_thread(run_support_crew, payload.message),
            timeout=CREW_TIMEOUT_SECONDS,
        )
    except asyncio.TimeoutError as exc:
        logger.warning("Support crew exceeded %.0f seconds", CREW_TIMEOUT_SECONDS)
        raise HTTPException(
            status_code=504,
            detail="The assistant took too long to respond. Please try again.",
        ) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except SupportCrewError as exc:
        logger.error("Support crew failed: %s", exc)
        detail = str(exc) if DEBUG else (
            "The support assistant is temporarily unavailable. Please try again shortly."
        )
        raise HTTPException(status_code=503, detail=detail) from exc

    return ChatResponse(answer=answer)


# Mount the frontend last so the API routes above take priority.
if FRONTEND_DIR.is_dir():
    app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="frontend")
else:
    logger.warning("Frontend directory not found at %s", FRONTEND_DIR)


if __name__ == "__main__":
    import uvicorn

    host = os.getenv("APP_HOST", "0.0.0.0")
    port = int(os.getenv("PORT", os.getenv("APP_PORT", "8000")))
    uvicorn.run(
        "app:app",
        host=host,
        port=port,
        reload=DEBUG,
    )
