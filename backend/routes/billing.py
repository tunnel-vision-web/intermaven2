from datetime import datetime, timezone
import os
from typing import Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
import stripe

from config import db, logger
from utils import get_current_user

router = APIRouter(prefix="/api/billing", tags=["billing"])

STRIPE_SECRET_KEY = os.environ.get("STRIPE_SECRET_KEY", "").strip()
DEFAULT_METER_EVENT = os.environ.get("STRIPE_USAGE_METER_EVENT_NAME", "intermaven_ai_credits")


def _stripe_configured() -> bool:
    key = os.environ.get("STRIPE_SECRET_KEY", "").strip() or STRIPE_SECRET_KEY
    return bool(key and key != "sk_test_mock_key")


def _get_stripe_client() -> stripe.StripeClient:
    key = os.environ.get("STRIPE_SECRET_KEY", "").strip() or STRIPE_SECRET_KEY
    if not key or key == "sk_test_mock_key":
        raise HTTPException(status_code=503, detail="Stripe Billing is not configured on this server.")
    return stripe.StripeClient(key)


def ensure_stripe_customer(user: dict) -> str:
    """Return the user's Stripe Customer ID, creating and persisting one if missing."""
    existing = user.get("stripe_customer_id")
    if existing:
        return existing

    client = _get_stripe_client()
    user_id_str = str(user["_id"])
    full_name = f"{user.get('first_name', '')} {user.get('last_name', '')}".strip() or user.get("email")

    customer = client.v1.customers.create(
        params={
            "email": user.get("email"),
            "name": full_name,
            "metadata": {"user_id": user_id_str},
        },
        options={"idempotency_key": f"customer_{user_id_str}"},
    )
    customer_id = getattr(customer, "id", None) or customer.get("id")
    db.users.update_one(
        {"_id": user["_id"]},
        {"$set": {"stripe_customer_id": customer_id, "updated_at": datetime.now(timezone.utc)}},
    )
    user["stripe_customer_id"] = customer_id
    return customer_id


def record_stripe_usage(
    user: dict,
    *,
    units: int,
    identifier: str,
    event_name: Optional[str] = None,
) -> Optional[str]:
    """Emit a deduplicated Stripe Billing Meter event for a subscribed user.

    Returns the meter event identifier if sent, or None if skipped.
    """
    customer_id = user.get("stripe_customer_id")
    if units <= 0 or not customer_id or not _stripe_configured():
        return None

    client = _get_stripe_client()
    evt_name = (event_name or DEFAULT_METER_EVENT).strip()
    ts = int(datetime.now(timezone.utc).timestamp())

    client.v1.billing.meter_events.create(
        params={
            "event_name": evt_name,
            "identifier": identifier,
            "payload": {
                "stripe_customer_id": customer_id,
                "value": str(units),
            },
            "timestamp": ts,
        }
    )
    db.usage_events.update_one(
        {"identifier": identifier},
        {
            "$setOnInsert": {
                "identifier": identifier,
                "user_id": user["_id"],
                "stripe_customer_id": customer_id,
                "event_name": evt_name,
                "units": units,
                "created_at": datetime.now(timezone.utc),
            }
        },
        upsert=True,
    )
    return identifier


class SubscriptionCheckoutRequest(BaseModel):
    price_id: Optional[str] = None
    callback_url: str
    idempotency_key: Optional[str] = None


class BillingPortalRequest(BaseModel):
    return_url: str


class UsageEventRequest(BaseModel):
    units: int = Field(..., gt=0)
    event_name: Optional[str] = None
    identifier: Optional[str] = None


@router.post("/subscriptions/checkout")
async def create_subscription_checkout(
    payload: SubscriptionCheckoutRequest,
    current_user: dict = Depends(get_current_user),
):
    """Create a Stripe Checkout Session in subscription mode for usage-based or recurring billing."""
    price_id = (payload.price_id or os.environ.get("STRIPE_USAGE_PRICE_ID", "")).strip()
    if not price_id:
        raise HTTPException(status_code=400, detail="A Stripe recurring/metered price_id is required.")

    customer_id = ensure_stripe_customer(current_user)
    client = _get_stripe_client()
    idem_key = (payload.idempotency_key or "").strip() or f"sub_{current_user['_id']}_{uuid.uuid4().hex[:10]}"

    sep = "&" if "?" in payload.callback_url else "?"
    session = client.v1.checkout.sessions.create(
        params={
            "mode": "subscription",
            "customer": customer_id,
            "line_items": [{"price": price_id}],
            "success_url": f"{payload.callback_url}{sep}subscription=success&session_id={{CHECKOUT_SESSION_ID}}",
            "cancel_url": f"{payload.callback_url}{sep}subscription=cancelled",
            "metadata": {"user_id": str(current_user["_id"]), "type": "subscription"},
        },
        options={"idempotency_key": f"sub_checkout_{idem_key}"},
    )
    return {"success": True, "session_id": session.id, "redirect_url": session.url}


@router.post("/portal")
async def create_billing_portal_session(
    payload: BillingPortalRequest,
    current_user: dict = Depends(get_current_user),
):
    """Create a Stripe Customer Portal session so users can manage subscriptions and payment methods."""
    customer_id = ensure_stripe_customer(current_user)
    client = _get_stripe_client()
    session = client.v1.billing_portal.sessions.create(
        params={"customer": customer_id, "return_url": payload.return_url}
    )
    return {"success": True, "url": session.url}


@router.post("/usage")
async def report_usage_event(
    payload: UsageEventRequest,
    current_user: dict = Depends(get_current_user),
):
    """Record a metered usage event for the authenticated user."""
    if not current_user.get("stripe_customer_id"):
        ensure_stripe_customer(current_user)

    identifier = (payload.identifier or "").strip() or f"usage_{current_user['_id']}_{uuid.uuid4().hex[:12]}"
    recorded = record_stripe_usage(
        current_user,
        units=payload.units,
        identifier=identifier,
        event_name=payload.event_name,
    )
    if not recorded:
        raise HTTPException(status_code=503, detail="Unable to record Stripe meter event.")
    return {"success": True, "identifier": recorded, "units": payload.units}


@router.get("/status")
async def get_billing_status(current_user: dict = Depends(get_current_user)):
    """Return the user's Stripe Customer/subscription status and recent usage events."""
    recent_usage = list(
        db.usage_events.find({"user_id": current_user["_id"]})
        .sort("created_at", -1)
        .limit(20)
    )
    for evt in recent_usage:
        evt["_id"] = str(evt["_id"])
        evt["user_id"] = str(evt["user_id"])
    return {
        "stripe_customer_id": current_user.get("stripe_customer_id"),
        "subscription_id": current_user.get("stripe_subscription_id"),
        "subscription_status": current_user.get("stripe_subscription_status", "none"),
        "recent_usage": recent_usage,
    }
