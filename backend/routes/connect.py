from datetime import datetime, timezone
import os
from typing import Optional

from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
import stripe

from config import db, logger
from utils import get_current_user

router = APIRouter(prefix="/api/connect", tags=["connect"])

STRIPE_SECRET_KEY = os.environ.get("STRIPE_SECRET_KEY", "").strip()


def _stripe_configured() -> bool:
    key = os.environ.get("STRIPE_SECRET_KEY", "").strip() or STRIPE_SECRET_KEY
    return bool(key and key != "sk_test_mock_key")


def _get_stripe_client() -> stripe.StripeClient:
    key = os.environ.get("STRIPE_SECRET_KEY", "").strip() or STRIPE_SECRET_KEY
    if not key or key == "sk_test_mock_key":
        raise HTTPException(status_code=503, detail="Stripe Connect is not configured on this server.")
    return stripe.StripeClient(key)


def _extract_transfers_status(account_obj) -> str:
    """Extract recipient stripe_transfers capability status from a v2 Account object."""
    config = getattr(account_obj, "configuration", None) or (
        account_obj.get("configuration") if isinstance(account_obj, dict) else None
    )
    if not config:
        return "inactive"
    recipient = getattr(config, "recipient", None) or (
        config.get("recipient") if isinstance(config, dict) else None
    )
    if not recipient:
        return "inactive"
    caps = getattr(recipient, "capabilities", None) or (
        recipient.get("capabilities") if isinstance(recipient, dict) else None
    )
    if not caps:
        return "inactive"
    balance = getattr(caps, "stripe_balance", None) or (
        caps.get("stripe_balance") if isinstance(caps, dict) else None
    )
    if not balance:
        return "inactive"
    transfers = getattr(balance, "stripe_transfers", None) or (
        balance.get("stripe_transfers") if isinstance(balance, dict) else None
    )
    if not transfers:
        return "inactive"
    status = getattr(transfers, "status", None) or (
        transfers.get("status") if isinstance(transfers, dict) else None
    )
    return status or "inactive"


def transfer_to_connected_account(
    *,
    account_id: str,
    amount_cents: int,
    currency: str = "usd",
    idempotency_key: str,
    transfer_group: Optional[str] = None,
    metadata: Optional[dict] = None,
):
    """Verify recipient stripe_transfers capability is active and create a Stripe Transfer."""
    if amount_cents <= 0:
        raise HTTPException(status_code=400, detail="Transfer amount must be positive.")

    client = _get_stripe_client()
    account = client.v2.core.accounts.retrieve(
        account_id,
        params={"include": ["configuration.recipient", "requirements"]},
    )
    status = _extract_transfers_status(account)
    if status != "active":
        raise HTTPException(
            status_code=400,
            detail=f"Connected account {account_id} transfers capability is '{status}', not active.",
        )

    transfer_params = {
        "amount": amount_cents,
        "currency": currency.lower(),
        "destination": account_id,
        "metadata": metadata or {},
    }
    if transfer_group:
        transfer_params["transfer_group"] = transfer_group

    return client.v1.transfers.create(
        params=transfer_params,
        options={"idempotency_key": idempotency_key},
    )


class ConnectAccountCreateRequest(BaseModel):
    country: str = Field(default="US", min_length=2, max_length=2)
    display_name: Optional[str] = None


class ConnectTransferRequest(BaseModel):
    recipient_user_id: str
    amount_usd: float = Field(..., gt=0)
    transfer_group: Optional[str] = None
    reason: Optional[str] = "creator_payout"


class TipCheckoutRequest(BaseModel):
    recipient_user_id: str
    amount_usd: float = Field(..., ge=1.0)
    creator_name: Optional[str] = None
    callback_url: str


@router.post("/accounts")
async def create_or_get_connected_account(
    payload: ConnectAccountCreateRequest,
    current_user: dict = Depends(get_current_user),
):
    """Create (or return) a Stripe Connect v2 recipient account for the authenticated creator/affiliate."""
    existing_id = current_user.get("stripe_connect_account_id")
    if existing_id:
        return {"success": True, "account_id": existing_id, "existing": True}

    client = _get_stripe_client()
    user_id_str = str(current_user["_id"])
    display_name = (
        payload.display_name
        or f"{current_user.get('first_name', '')} {current_user.get('last_name', '')}".strip()
        or current_user.get("email", "Intermaven Creator")
    )

    account = client.v2.core.accounts.create(
        params={
            "contact_email": current_user.get("email"),
            "display_name": display_name,
            "dashboard": "express",
            "identity": {"country": payload.country.upper()},
            "defaults": {
                "responsibilities": {
                    "fees_collector": "application",
                    "losses_collector": "application",
                }
            },
            "configuration": {
                "recipient": {
                    "capabilities": {
                        "stripe_balance": {
                            "stripe_transfers": {"requested": True}
                        }
                    }
                }
            },
            "include": ["configuration.recipient", "requirements"],
            "metadata": {"user_id": user_id_str},
        },
        options={"idempotency_key": f"connect_account_{user_id_str}"},
    )

    account_id = getattr(account, "id", None) or account.get("id")
    now = datetime.now(timezone.utc)
    db.users.update_one(
        {"_id": current_user["_id"]},
        {"$set": {"stripe_connect_account_id": account_id, "updated_at": now}},
    )
    if current_user.get("email"):
        db.affiliates.update_many(
            {"email": current_user["email"]},
            {"$set": {"stripe_account_id": account_id}},
        )

    return {
        "success": True,
        "account_id": account_id,
        "transfers_status": _extract_transfers_status(account),
        "existing": False,
    }


@router.get("/accounts/me")
async def get_my_connected_account(current_user: dict = Depends(get_current_user)):
    """Return the authenticated user's Connect recipient status and capability state."""
    account_id = current_user.get("stripe_connect_account_id")
    if not account_id:
        return {
            "connected": False,
            "account_id": None,
            "transfers_status": "not_created",
            "transfers_enabled": False,
        }

    client = _get_stripe_client()
    account = client.v2.core.accounts.retrieve(
        account_id,
        params={"include": ["configuration.recipient", "requirements"]},
    )
    transfers_status = _extract_transfers_status(account)
    return {
        "connected": True,
        "account_id": account_id,
        "transfers_status": transfers_status,
        "transfers_enabled": transfers_status == "active",
    }


@router.post("/account-session")
async def create_connect_account_session(current_user: dict = Depends(get_current_user)):
    """Create an AccountSession client_secret for @stripe/connect-js embedded onboarding and payouts."""
    account_id = current_user.get("stripe_connect_account_id")
    if not account_id:
        raise HTTPException(status_code=404, detail="No Connect account found. Create one first.")

    client = _get_stripe_client()
    session = client.v1.account_sessions.create(
        params={
            "account": account_id,
            "components": {
                "account_onboarding": {"enabled": True},
                "notification_banner": {"enabled": True},
                "payouts": {"enabled": True},
                "balances": {"enabled": True},
            },
        }
    )
    return {"client_secret": session.client_secret, "account_id": account_id}


@router.post("/login-link")
async def create_express_login_link(current_user: dict = Depends(get_current_user)):
    """Generate a single-use Express Dashboard login link for the creator's connected account."""
    account_id = current_user.get("stripe_connect_account_id")
    if not account_id:
        raise HTTPException(status_code=404, detail="No Connect account found. Create one first.")

    client = _get_stripe_client()
    link = client.v1.accounts.login_links.create(account_id)
    return {"url": link.url}


@router.post("/transfers")
async def create_connect_transfer(
    payload: ConnectTransferRequest,
    current_user: dict = Depends(get_current_user),
):
    """Admin-only: transfer platform funds to a creator's active Connect recipient account."""
    role = (current_user.get("role") or "").lower()
    if role not in ("admin", "superadmin"):
        raise HTTPException(status_code=403, detail="Admin privileges required.")

    try:
        target_oid = ObjectId(payload.recipient_user_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid recipient_user_id")

    recipient = db.users.find_one({"_id": target_oid})
    if not recipient or not recipient.get("stripe_connect_account_id"):
        raise HTTPException(status_code=404, detail="Recipient does not have a Connect account.")

    amount_cents = int(round(payload.amount_usd * 100))
    idem_key = f"transfer_{payload.recipient_user_id}_{amount_cents}_{payload.transfer_group or 'manual'}"
    transfer = transfer_to_connected_account(
        account_id=recipient["stripe_connect_account_id"],
        amount_cents=amount_cents,
        currency="usd",
        idempotency_key=idem_key,
        transfer_group=payload.transfer_group,
        metadata={"reason": payload.reason or "creator_payout", "initiated_by": str(current_user["_id"])},
    )
    return {"success": True, "transfer_id": getattr(transfer, "id", None)}


@router.post("/tip-checkout")
async def create_tip_checkout_session(
    payload: TipCheckoutRequest,
    current_user: dict = Depends(get_current_user),
):
    """Create a Destination Charge Checkout Session for tipping a creator (e.g. TuneStream)."""
    try:
        target_oid = ObjectId(payload.recipient_user_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid recipient_user_id")

    recipient = db.users.find_one({"_id": target_oid})
    account_id = recipient.get("stripe_connect_account_id") if recipient else None
    if not account_id:
        raise HTTPException(status_code=404, detail="Creator has not set up Stripe payouts yet.")

    client = _get_stripe_client()
    account = client.v2.core.accounts.retrieve(
        account_id,
        params={"include": ["configuration.recipient"]},
    )
    if _extract_transfers_status(account) != "active":
        raise HTTPException(status_code=400, detail="Creator payout account is not active yet.")

    amount_cents = int(round(payload.amount_usd * 100))
    tx_doc = {
        "user_id": current_user["_id"],
        "recipient_user_id": target_oid,
        "type": "creator_tip",
        "amount": payload.amount_usd,
        "currency": "USD",
        "status": "pending",
        "gateway": "stripe",
        "created_at": datetime.now(timezone.utc),
    }
    tx_res = db.transactions.insert_one(tx_doc)
    tx_id = str(tx_res.inserted_id)

    sep = "&" if "?" in payload.callback_url else "?"
    session = client.v1.checkout.sessions.create(
        params={
            "mode": "payment",
            "line_items": [{
                "price_data": {
                    "currency": "usd",
                    "product_data": {
                        "name": f"Tip for {payload.creator_name or recipient.get('first_name') or 'Creator'}",
                    },
                    "unit_amount": amount_cents,
                },
                "quantity": 1,
            }],
            "payment_intent_data": {
                "transfer_data": {"destination": account_id},
            },
            "success_url": f"{payload.callback_url}{sep}tip=success&ref={tx_id}&session_id={{CHECKOUT_SESSION_ID}}",
            "cancel_url": f"{payload.callback_url}{sep}tip=cancelled",
            "metadata": {
                "transaction_id": tx_id,
                "type": "creator_tip",
                "recipient_user_id": payload.recipient_user_id,
            },
        },
        options={"idempotency_key": f"tip_checkout_{tx_id}"},
    )
    db.transactions.update_one(
        {"_id": tx_res.inserted_id},
        {"$set": {"stripe_session_id": session.id, "stripe_session_url": session.url}},
    )
    return {"success": True, "transaction_id": tx_id, "redirect_url": session.url}
