from fastapi import APIRouter, Depends, HTTPException, Request, BackgroundTasks
from pydantic import BaseModel
from typing import Optional
import asyncio
import base64
import os
import uuid
import httpx
import stripe
from bson import ObjectId
from datetime import datetime, timezone

from config import db
from utils import get_current_user, get_plan_credits
from pricing import PLANS, price_in
from regions import CURRENCIES

router = APIRouter(prefix="/api/payments", tags=["payments"])

STRIPE_SECRET_KEY = os.environ.get("STRIPE_SECRET_KEY", "").strip()
if STRIPE_SECRET_KEY and STRIPE_SECRET_KEY != "sk_test_mock_key":
    stripe.api_key = STRIPE_SECRET_KEY

PESAPAL_ENV = os.environ.get("PESAPAL_ENVIRONMENT", "sandbox")
PESAPAL_BASE_URL = (
    os.environ.get("PESAPAL_SANDBOX_BASE_URL", "https://cybqa.pesapal.com/pesapalv3")
    if PESAPAL_ENV == "sandbox"
    else os.environ.get("PESAPAL_PROD_BASE_URL", "https://pay.pesapal.com/v3")
)
PESAPAL_CONSUMER_KEY = os.environ.get("PESAPAL_CONSUMER_KEY", "").strip()
PESAPAL_CONSUMER_SECRET = os.environ.get("PESAPAL_CONSUMER_SECRET", "").strip()

PLAN_RANK = {"free": 0, "creator": 1, "pro": 2}
PLAN_MAP = {p["id"]: p for p in PLANS}
PLAN_UNLOCKED_APPS = {
    "creator": ["brandkit", "musicbio", "social", "syncpitch", "bizpitch", "epk", "distro"],
    "pro": ["brandkit", "musicbio", "social", "syncpitch", "bizpitch", "epk", "distro", "hosting", "pos", "crm"],
}
ZERO_DECIMAL_CURRENCIES = {
    "BIF", "CLP", "DJF", "GNF", "JPY", "KMF", "KRW", "MGA",
    "PYG", "RWF", "UGX", "VND", "VUV", "XAF", "XOF", "XPF",
}


def _stripe_configured() -> bool:
    return bool(STRIPE_SECRET_KEY and STRIPE_SECRET_KEY != "sk_test_mock_key")


def _pesapal_configured() -> bool:
    return bool(PESAPAL_CONSUMER_KEY and PESAPAL_CONSUMER_SECRET)


def _simulation_enabled() -> bool:
    return os.environ.get("PAYMENT_SIMULATION", "false").strip().lower() == "true"


def deliver_plan_entitlement(transaction: dict) -> bool:
    """Atomically mark a transaction completed and deliver plan + stacked credits.
    Returns True if delivered on this call, False if already completed."""
    now = datetime.now(timezone.utc)
    updated_tx = db.transactions.find_one_and_update(
        {"_id": transaction["_id"], "status": {"$ne": "completed"}},
        {"$set": {"status": "completed", "completed_at": now}},
    )
    if not updated_tx:
        return False

    plan = transaction["plan"]
    credits_to_add = int(transaction.get("credits_to_add") or get_plan_credits(plan))
    user_doc = db.users.find_one({"_id": transaction["user_id"]}) or {}
    current_plan = (user_doc.get("plan") or "free").lower()
    new_plan = plan if PLAN_RANK.get(plan, 0) >= PLAN_RANK.get(current_plan, 0) else current_plan

    update_ops: dict = {
        "$set": {"plan": new_plan, "updated_at": now},
        "$inc": {"credits": credits_to_add},
    }
    unlocked = PLAN_UNLOCKED_APPS.get(plan)
    if unlocked:
        update_ops["$addToSet"] = {"apps": {"$each": unlocked}}

    db.users.update_one({"_id": transaction["user_id"]}, update_ops)

    db.notifications.insert_one({
        "user_id": transaction["user_id"],
        "icon": "💳",
        "title": "Payment Successful!",
        "text": f"Your {plan.capitalize()} pack is active (+{credits_to_add:,} credits).",
        "read": False,
        "created_at": now,
    })
    return True


async def get_pesapal_token():
    if not _pesapal_configured():
        raise HTTPException(status_code=503, detail="Pesapal credentials not configured")

    async with httpx.AsyncClient(timeout=15.0) as client:
        response = await client.post(
            f"{PESAPAL_BASE_URL}/api/Auth/RequestToken",
            json={
                "consumer_key": PESAPAL_CONSUMER_KEY,
                "consumer_secret": PESAPAL_CONSUMER_SECRET,
            },
            headers={"Content-Type": "application/json"},
        )
        if response.status_code == 200:
            return response.json().get("token")
        raise HTTPException(status_code=502, detail="Failed to authenticate with Pesapal")


class PaymentInitiate(BaseModel):
    plan: str
    amount: Optional[float] = None
    currency: Optional[str] = "KES"
    phone: Optional[str] = None
    callback_url: str
    method: Optional[str] = "auto"  # auto | stripe | pesapal | mpesa
    idempotency_key: Optional[str] = None


def _compute_stripe_unit_amount(amount: float, currency: str) -> int:
    """Convert a major-unit amount into Stripe's smallest currency unit."""
    if currency.upper() in ZERO_DECIMAL_CURRENCIES:
        return int(round(amount))
    return int(round(amount * 100))


def _stripe_session_matches_transaction(sess: dict, transaction: dict) -> bool:
    """Verify session ID, metadata transaction_id, and same-currency amount match the stored transaction."""
    stored_sid = transaction.get("stripe_session_id")
    sess_id = sess.get("id") if isinstance(sess, dict) else getattr(sess, "id", None)
    if stored_sid and sess_id and stored_sid != sess_id:
        return False

    metadata = (sess.get("metadata") if isinstance(sess, dict) else getattr(sess, "metadata", None)) or {}
    meta_tx_id = metadata.get("transaction_id")
    if meta_tx_id and meta_tx_id != str(transaction["_id"]):
        return False

    sess_currency = ((sess.get("currency") if isinstance(sess, dict) else getattr(sess, "currency", None)) or "").lower()
    tx_currency = (transaction.get("stripe_currency") or transaction.get("currency") or "").lower()
    expected_amount = transaction.get("stripe_unit_amount")
    sess_amount = sess.get("amount_total") if isinstance(sess, dict) else getattr(sess, "amount_total", None)
    if expected_amount is not None and sess_currency and tx_currency and sess_currency == tx_currency:
        if sess_amount is not None and int(sess_amount) != int(expected_amount):
            return False

    return True


def _reconcile_stripe_session(transaction: dict, stripe_sid: str) -> str:
    """Retrieve the latest Checkout Session from Stripe and reconcile local transaction state.

    Returns the resulting status ('completed', 'expired', 'failed', 'pending', or 'mismatch').
    """
    sess = stripe.checkout.Session.retrieve(stripe_sid)
    if not _stripe_session_matches_transaction(sess, transaction):
        return "mismatch"

    if not transaction.get("stripe_session_id"):
        db.transactions.update_one(
            {"_id": transaction["_id"], "stripe_session_id": {"$exists": False}},
            {"$set": {"gateway": "stripe", "stripe_session_id": stripe_sid}},
        )

    payment_status = sess.get("payment_status") if isinstance(sess, dict) else getattr(sess, "payment_status", None)
    session_status = sess.get("status") if isinstance(sess, dict) else getattr(sess, "status", None)

    if payment_status == "paid":
        deliver_plan_entitlement(transaction)
        return "completed"
    if session_status == "expired":
        db.transactions.update_one(
            {"_id": transaction["_id"], "status": "pending"},
            {"$set": {"status": "expired", "updated_at": datetime.now(timezone.utc)}},
        )
        return "expired"
    return transaction.get("status", "pending")


@router.get("/methods")
async def get_payment_methods():
    """Return configured payment protocols for the checkout modal."""
    return {
        "stripe": _stripe_configured(),
        "pesapal": _pesapal_configured(),
        "mpesa": bool(os.environ.get("MPESA_CONSUMER_KEY") and os.environ.get("MPESA_CONSUMER_SECRET")),
        "simulation": _simulation_enabled(),
    }


@router.post("/initiate")
async def initiate_payment(
    payment: PaymentInitiate,
    background_tasks: BackgroundTasks,
    current_user: dict = Depends(get_current_user),
):
    plan_id = payment.plan.lower().strip()
    if plan_id == "free":
        raise HTTPException(status_code=400, detail="Free starter pack does not require payment.")
    if plan_id not in PLAN_MAP:
        raise HTTPException(status_code=400, detail="Invalid plan selected.")

    plan_spec = PLAN_MAP[plan_id]
    plan_kes = plan_spec["kes"]
    target_currency = (payment.currency or "KES").upper().strip()
    if target_currency not in CURRENCIES:
        target_currency = "KES"

    server_priced = price_in(plan_kes, target_currency)
    canonical_amount = server_priced["amount"]
    credits_to_add = get_plan_credits(plan_id)
    preferred_method = (payment.method or "auto").lower().strip()
    client_idem_key = (payment.idempotency_key or "").strip() or None

    if client_idem_key:
        existing_tx = db.transactions.find_one({
            "user_id": current_user["_id"],
            "idempotency_key": client_idem_key,
        })
        if existing_tx and existing_tx.get("stripe_session_url"):
            return {
                "success": True,
                "transaction_id": str(existing_tx["_id"]),
                "redirect_url": existing_tx["stripe_session_url"],
            }

    transaction = {
        "user_id": current_user["_id"],
        "plan": plan_id,
        "amount": canonical_amount,
        "currency": target_currency,
        "kes_amount": plan_kes,
        "credits_to_add": credits_to_add,
        "status": "pending",
        "created_at": datetime.now(timezone.utc),
    }
    if client_idem_key:
        transaction["idempotency_key"] = client_idem_key
    result = db.transactions.insert_one(transaction)
    transaction_id = str(result.inserted_id)

    # 0. Direct M-Pesa STK Push for plan purchase
    if preferred_method == "mpesa":
        raw_phone = (payment.phone or current_user.get("phone") or "").strip()
        if not raw_phone:
            db.transactions.delete_one({"_id": result.inserted_id})
            raise HTTPException(status_code=400, detail="Phone number is required for M-Pesa STK Push.")
        phone = raw_phone.lstrip("+")
        if phone.startswith("0"):
            phone = "254" + phone[1:]
        elif not phone.startswith("254"):
            phone = "254" + phone

        checkout_request_id = f"ws_CO_{uuid.uuid4().hex[:16]}"
        access_token = await get_mpesa_access_token()
        if access_token:
            shortcode = os.environ.get("MPESA_SHORTCODE", "174379")
            passkey = os.environ.get("MPESA_PASSKEY", "")
            timestamp = datetime.now(timezone.utc).strftime("%Y%m%d%H%M%S")
            password = base64.b64encode(f"{shortcode}{passkey}{timestamp}".encode()).decode()
            callback_url = os.environ.get(
                "MPESA_CALLBACK_URL", "https://api.intermaven.io/api/payments/mpesa/callback"
            )
            base_url = os.environ.get("MPESA_BASE_URL", "https://sandbox.safaricom.co.ke")
            stk_payload = {
                "BusinessShortCode": shortcode,
                "Password": password,
                "Timestamp": timestamp,
                "TransactionType": "CustomerPayBillOnline",
                "Amount": int(round(plan_kes)),
                "PartyA": phone,
                "PartyB": shortcode,
                "PhoneNumber": phone,
                "CallBackURL": callback_url,
                "AccountReference": "Intermaven",
                "TransactionDesc": f"Intermaven {plan_spec['name']}",
            }
            try:
                async with httpx.AsyncClient(timeout=15.0) as client:
                    res = await client.post(
                        f"{base_url}/mpesa/stkpush/v1/processrequest",
                        json=stk_payload,
                        headers={"Authorization": f"Bearer {access_token}"},
                    )
                    if res.status_code == 200 and res.json().get("ResponseCode") == "0":
                        checkout_request_id = res.json().get("CheckoutRequestID", checkout_request_id)
                        db.transactions.update_one(
                            {"_id": result.inserted_id},
                            {"$set": {"gateway": "mpesa", "type": "mpesa_stk", "checkout_request_id": checkout_request_id, "phone": phone}},
                        )
                        return {
                            "success": True,
                            "mode": "stk_push",
                            "transaction_id": transaction_id,
                            "checkout_request_id": checkout_request_id,
                            "message": "STK Push sent. Please check your phone for the M-Pesa PIN prompt.",
                        }
            except Exception as mpesa_err:
                db.transactions.update_one(
                    {"_id": result.inserted_id},
                    {"$set": {"mpesa_error": str(mpesa_err)}},
                )

        if _simulation_enabled():
            db.transactions.update_one(
                {"_id": result.inserted_id},
                {"$set": {"gateway": "mpesa", "type": "mpesa_stk", "checkout_request_id": checkout_request_id, "phone": phone}},
            )
            background_tasks.add_task(
                simulate_mpesa_completion,
                checkout_request_id,
                str(current_user["_id"]),
                credits_to_add,
                f"{plan_spec['name']} (+{credits_to_add} credits)",
            )
            return {
                "success": True,
                "mode": "stk_push",
                "transaction_id": transaction_id,
                "checkout_request_id": checkout_request_id,
                "message": "Sandbox STK Push initiated. Confirming payment...",
            }

        db.transactions.update_one(
            {"_id": result.inserted_id},
            {"$set": {"status": "failed", "error_description": "M-Pesa Daraja credentials not configured"}},
        )
        raise HTTPException(
            status_code=503,
            detail="M-Pesa STK Push is not configured on this server. Try Card/Stripe or Pesapal, or configure MPESA_CONSUMER_KEY & MPESA_CONSUMER_SECRET.",
        )

    # 1. Stripe Checkout
    if preferred_method in ("auto", "stripe") and _stripe_configured():
        try:
            stripe_cur = target_currency.lower()
            unit_amount = _compute_stripe_unit_amount(canonical_amount, target_currency)
            session = stripe.checkout.Session.create(
                line_items=[{
                    "price_data": {
                        "currency": stripe_cur,
                        "product_data": {
                            "name": f"Intermaven {plan_spec['name']} (+{credits_to_add:,} credits)",
                        },
                        "unit_amount": unit_amount,
                    },
                    "quantity": 1,
                }],
                mode="payment",
                success_url=payment.callback_url + f"?payment=success&ref={transaction_id}&session_id={{CHECKOUT_SESSION_ID}}",
                cancel_url=payment.callback_url + "?payment=cancelled",
                metadata={
                    "transaction_id": transaction_id,
                    "user_id": str(current_user["_id"]),
                    "plan": plan_id,
                },
                idempotency_key=f"checkout_session_{client_idem_key or transaction_id}",
            )
            db.transactions.update_one(
                {"_id": result.inserted_id},
                {
                    "$set": {
                        "gateway": "stripe",
                        "stripe_session_id": session.id,
                        "stripe_session_url": session.url,
                        "stripe_currency": stripe_cur,
                        "stripe_unit_amount": unit_amount,
                    }
                },
            )
            return {
                "success": True,
                "transaction_id": transaction_id,
                "redirect_url": session.url,
            }
        except Exception as stripe_err:
            db.transactions.update_one(
                {"_id": result.inserted_id},
                {"$set": {"stripe_error": str(stripe_err)}},
            )

    # 2. Pesapal Checkout
    if preferred_method in ("auto", "pesapal") and _pesapal_configured():
        try:
            token = await get_pesapal_token()
            async with httpx.AsyncClient(timeout=15.0) as client:
                order_data = {
                    "id": transaction_id,
                    "currency": "KES",
                    "amount": plan_kes,
                    "description": f"Intermaven {plan_spec['name']} (+{credits_to_add:,} credits)",
                    "callback_url": f"{payment.callback_url}?payment=success&ref={transaction_id}",
                    "notification_id": os.environ.get("PESAPAL_IPN_ID", ""),
                    "billing_address": {
                        "email_address": current_user.get("email"),
                        "phone_number": payment.phone or current_user.get("phone", ""),
                        "first_name": current_user.get("first_name", ""),
                        "last_name": current_user.get("last_name", ""),
                    },
                }
                response = await client.post(
                    f"{PESAPAL_BASE_URL}/api/Transactions/SubmitOrderRequest",
                    json=order_data,
                    headers={
                        "Authorization": f"Bearer {token}",
                        "Content-Type": "application/json",
                    },
                )
                if response.status_code == 200:
                    data = response.json()
                    db.transactions.update_one(
                        {"_id": result.inserted_id},
                        {
                            "$set": {
                                "gateway": "pesapal",
                                "order_tracking_id": data.get("order_tracking_id"),
                            }
                        },
                    )
                    return {
                        "success": True,
                        "transaction_id": transaction_id,
                        "redirect_url": data.get("redirect_url"),
                        "order_tracking_id": data.get("order_tracking_id"),
                    }
        except Exception as pesapal_err:
            db.transactions.update_one(
                {"_id": result.inserted_id},
                {"$set": {"pesapal_error": str(pesapal_err)}},
            )

    # 3. Sandbox Simulation fallback (only when PAYMENT_SIMULATION=true)
    if _simulation_enabled():
        db.transactions.update_one(
            {"_id": result.inserted_id},
            {"$set": {"gateway": "simulation"}},
        )
        sep = "&" if "?" in payment.callback_url else "?"
        return {
            "success": True,
            "transaction_id": transaction_id,
            "redirect_url": f"{payment.callback_url}{sep}payment=success&ref={transaction_id}&sim=1",
        }

    db.transactions.update_one(
        {"_id": result.inserted_id},
        {"$set": {"status": "failed", "error_description": "No payment gateway configured or available"}},
    )
    raise HTTPException(
        status_code=503,
        detail="Payment gateway is currently unavailable. Please configure Stripe or Pesapal credentials or contact support@intermaven.io.",
    )


@router.get("/verify/{transaction_id}")
async def verify_payment(
    transaction_id: str,
    session_id: Optional[str] = None,
    current_user: dict = Depends(get_current_user),
):
    try:
        tx_oid = ObjectId(transaction_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid transaction reference")

    transaction = db.transactions.find_one({"_id": tx_oid, "user_id": current_user["_id"]})
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")

    if transaction.get("status") == "completed":
        return {
            "success": True,
            "status": "completed",
            "plan": transaction.get("plan"),
            "credits_added": transaction.get("credits_to_add", 0),
        }

    # Check Stripe session if applicable
    if transaction.get("gateway") == "simulation" and _simulation_enabled():
        deliver_plan_entitlement(transaction)
        return {
            "success": True,
            "status": "completed",
            "plan": transaction.get("plan"),
            "credits_added": transaction.get("credits_to_add", 0),
        }

    stripe_sid = transaction.get("stripe_session_id") or session_id
    if session_id and transaction.get("stripe_session_id") and session_id != transaction.get("stripe_session_id"):
        raise HTTPException(status_code=400, detail="Session mismatch for transaction")

    if stripe_sid and _stripe_configured():
        try:
            reconciled = _reconcile_stripe_session(transaction, stripe_sid)
            if reconciled == "completed":
                return {
                    "success": True,
                    "status": "completed",
                    "plan": transaction.get("plan"),
                    "credits_added": transaction.get("credits_to_add", 0),
                }
            if reconciled in ("expired", "mismatch"):
                return {"success": False, "status": reconciled}
        except Exception:
            pass

    # Check Pesapal if applicable
    tracking_id = transaction.get("order_tracking_id")
    if tracking_id and _pesapal_configured():
        try:
            token = await get_pesapal_token()
            async with httpx.AsyncClient(timeout=15.0) as client:
                resp = await client.get(
                    f"{PESAPAL_BASE_URL}/api/Transactions/GetTransactionStatus?orderTrackingId={tracking_id}",
                    headers={"Authorization": f"Bearer {token}"},
                )
                if resp.status_code == 200:
                    desc = resp.json().get("payment_status_description", "").lower()
                    if desc == "completed":
                        deliver_plan_entitlement(transaction)
                        return {
                            "success": True,
                            "status": "completed",
                            "plan": transaction.get("plan"),
                            "credits_added": transaction.get("credits_to_add", 0),
                        }
        except Exception:
            pass

    return {"success": False, "status": transaction.get("status", "pending")}


@router.post("/callback")
async def payment_callback(data: dict):
    order_tracking_id = data.get("OrderTrackingId")
    if not order_tracking_id:
        raise HTTPException(status_code=400, detail="Missing OrderTrackingId")

    transaction = db.transactions.find_one({"order_tracking_id": order_tracking_id})
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")

    if transaction.get("status") == "completed":
        return {"success": True, "status": "completed"}

    if _pesapal_configured():
        try:
            token = await get_pesapal_token()
            async with httpx.AsyncClient(timeout=15.0) as client:
                response = await client.get(
                    f"{PESAPAL_BASE_URL}/api/Transactions/GetTransactionStatus?orderTrackingId={order_tracking_id}",
                    headers={"Authorization": f"Bearer {token}"},
                )
                if response.status_code == 200:
                    status_data = response.json()
                    payment_status = status_data.get("payment_status_description", "").lower()
                    if payment_status == "completed":
                        deliver_plan_entitlement(transaction)
                        return {"success": True, "status": "completed"}
        except Exception:
            pass

    return {"success": False, "status": "pending"}


@router.get("/transactions")
async def get_transactions(current_user: dict = Depends(get_current_user)):
    transactions = list(
        db.transactions.find(
            {"user_id": current_user["_id"]},
            {"_id": 0, "user_id": 0},
        )
        .sort("created_at", -1)
        .limit(20)
    )

    for t in transactions:
        if isinstance(t.get("created_at"), datetime):
            t["created_at"] = t["created_at"].isoformat()
        if isinstance(t.get("completed_at"), datetime):
            t["completed_at"] = t["completed_at"].isoformat()

    return {"transactions": transactions}


@router.post("/stripe-webhook")
async def stripe_webhook(request: Request):
    payload = await request.body()
    sig_header = request.headers.get("stripe-signature")
    endpoint_secret = os.environ.get("STRIPE_WEBHOOK_SECRET", "")
    if not endpoint_secret:
        raise HTTPException(status_code=503, detail="Stripe webhook secret not configured")

    try:
        event = stripe.Webhook.construct_event(payload, sig_header, endpoint_secret)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid payload")
    except stripe.error.SignatureVerificationError:
        raise HTTPException(status_code=400, detail="Invalid signature")

    event_id = event.get("id")
    if event_id and db.stripe_webhook_events.find_one({"event_id": event_id}):
        return {"success": True, "duplicate": True}

    event_type = event.get("type")
    if event_type in (
        "checkout.session.completed",
        "checkout.session.async_payment_succeeded",
        "checkout.session.async_payment_failed",
        "checkout.session.expired",
    ):
        session_obj = event["data"]["object"]
        session_id = session_obj.get("id")
        metadata = session_obj.get("metadata") or {}
        transaction_id = metadata.get("transaction_id")

        transaction = None
        if transaction_id:
            try:
                transaction = db.transactions.find_one({"_id": ObjectId(transaction_id)})
            except Exception:
                raise HTTPException(status_code=400, detail="Invalid transaction_id in metadata")
        if not transaction and session_id:
            transaction = db.transactions.find_one({"stripe_session_id": session_id})

        if not transaction:
            # Record may not be committed yet; return 500 so Stripe retries.
            raise HTTPException(status_code=500, detail="Transaction record not ready")

        if session_id and _stripe_configured():
            reconciled = _reconcile_stripe_session(transaction, session_id)
            if reconciled == "mismatch":
                raise HTTPException(status_code=400, detail="Stripe session mismatch")
            if event_type == "checkout.session.async_payment_failed" and reconciled == "pending":
                db.transactions.update_one(
                    {"_id": transaction["_id"], "status": "pending"},
                    {"$set": {"status": "failed", "updated_at": datetime.now(timezone.utc)}},
                )
    elif event_type in (
        "customer.subscription.created",
        "customer.subscription.updated",
        "customer.subscription.deleted",
    ):
        sub_obj = event["data"]["object"]
        sub_id = sub_obj.get("id")
        if sub_id and _stripe_configured():
            fresh_sub = stripe.Subscription.retrieve(sub_id)
            customer_id = fresh_sub.get("customer")
            sub_status = fresh_sub.get("status")
            if customer_id:
                db.users.update_one(
                    {"stripe_customer_id": customer_id},
                    {
                        "$set": {
                            "stripe_subscription_id": sub_id,
                            "stripe_subscription_status": sub_status,
                            "updated_at": datetime.now(timezone.utc),
                        }
                    },
                )

    if event_id:
        db.stripe_webhook_events.update_one(
            {"event_id": event_id},
            {
                "$setOnInsert": {
                    "event_id": event_id,
                    "type": event_type,
                    "processed_at": datetime.now(timezone.utc),
                }
            },
            upsert=True,
        )

    return {"success": True}


class MpesaSTKPushRequest(BaseModel):
    phone: str
    amount: int
    item: str


class CardCollectRequest(BaseModel):
    card_name: str
    card_number: str
    amount: int
    item: str


async def simulate_mpesa_completion(checkout_request_id: str, user_id: str, amount: int, item: str):
    if item and "no-simulate" in item:
        return
    await asyncio.sleep(8)
    transaction = db.transactions.find_one_and_update(
        {"checkout_request_id": checkout_request_id, "status": "pending"},
        {"$set": {"status": "completed", "completed_at": datetime.now(timezone.utc)}},
    )
    if transaction:
        credits_to_add = int(amount)
        db.users.update_one(
            {"_id": ObjectId(user_id)},
            {"$inc": {"credits": credits_to_add}},
        )
        db.notifications.insert_one({
            "user_id": ObjectId(user_id),
            "icon": "📱",
            "title": "M-Pesa Payment Received",
            "text": f"Successfully collected KES {amount} for '{item}'. Added {credits_to_add} credits.",
            "read": False,
            "created_at": datetime.now(timezone.utc),
        })


async def simulate_card_completion(checkout_request_id: str, user_id: str, amount: int, item: str):
    if item and "no-simulate" in item:
        return
    await asyncio.sleep(3)
    transaction = db.transactions.find_one_and_update(
        {"checkout_request_id": checkout_request_id, "status": "pending"},
        {"$set": {"status": "completed", "completed_at": datetime.now(timezone.utc)}},
    )
    if transaction:
        credits_to_add = int(amount)
        db.users.update_one(
            {"_id": ObjectId(user_id)},
            {"$inc": {"credits": credits_to_add}},
        )
        db.notifications.insert_one({
            "user_id": ObjectId(user_id),
            "icon": "💳",
            "title": "Card Payment Received",
            "text": f"Successfully collected USD {amount} for '{item}'. Added {credits_to_add} credits.",
            "read": False,
            "created_at": datetime.now(timezone.utc),
        })


async def get_mpesa_access_token():
    consumer_key = os.environ.get("MPESA_CONSUMER_KEY")
    consumer_secret = os.environ.get("MPESA_CONSUMER_SECRET")
    if not consumer_key or not consumer_secret:
        return None
    base_url = os.environ.get("MPESA_BASE_URL", "https://sandbox.safaricom.co.ke")
    url = f"{base_url}/oauth/v1/generate?grant_type=client_credentials"
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.get(url, auth=(consumer_key, consumer_secret))
            if response.status_code == 200:
                return response.json().get("access_token")
    except Exception:
        pass
    return None


@router.post("/mpesa/stkpush")
async def mpesa_stkpush(
    req: MpesaSTKPushRequest,
    background_tasks: BackgroundTasks,
    current_user: dict = Depends(get_current_user),
):
    if req.amount <= 0:
        raise HTTPException(status_code=400, detail="Amount must be greater than zero.")

    phone = req.phone.strip()
    if phone.startswith("+"):
        phone = phone[1:]
    if phone.startswith("0"):
        phone = "254" + phone[1:]
    if not phone.startswith("254"):
        phone = "254" + phone

    checkout_request_id = f"ws_CO_{uuid.uuid4().hex[:16]}"
    access_token = await get_mpesa_access_token()

    if access_token:
        shortcode = os.environ.get("MPESA_SHORTCODE", "174379")
        passkey = os.environ.get("MPESA_PASSKEY", "")
        timestamp = datetime.now(timezone.utc).strftime("%Y%m%d%H%M%S")
        password = base64.b64encode(f"{shortcode}{passkey}{timestamp}".encode()).decode()
        callback_url = os.environ.get(
            "MPESA_CALLBACK_URL", "https://api.intermaven.io/api/payments/mpesa/callback"
        )
        base_url = os.environ.get("MPESA_BASE_URL", "https://sandbox.safaricom.co.ke")

        payload = {
            "BusinessShortCode": shortcode,
            "Password": password,
            "Timestamp": timestamp,
            "TransactionType": "CustomerPayBillOnline",
            "Amount": int(req.amount),
            "PartyA": phone,
            "PartyB": shortcode,
            "PhoneNumber": phone,
            "CallBackURL": callback_url,
            "AccountReference": "Intermaven",
            "TransactionDesc": req.item,
        }

        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                res = await client.post(
                    f"{base_url}/mpesa/stkpush/v1/processrequest",
                    json=payload,
                    headers={"Authorization": f"Bearer {access_token}"},
                )
                if res.status_code == 200:
                    res_data = res.json()
                    if res_data.get("ResponseCode") == "0":
                        checkout_request_id = res_data.get("CheckoutRequestID", checkout_request_id)
                        db.transactions.insert_one({
                            "user_id": current_user["_id"],
                            "type": "mpesa_stk",
                            "checkout_request_id": checkout_request_id,
                            "phone": phone,
                            "amount": req.amount,
                            "item": req.item,
                            "status": "pending",
                            "created_at": datetime.now(timezone.utc),
                        })
                        return {
                            "success": True,
                            "checkout_request_id": checkout_request_id,
                            "message": "STK Push sent. Please check your phone for the PIN prompt.",
                        }
        except Exception:
            pass

    # Pending transaction record (awaits real Daraja callback; optional simulation only when PAYMENT_SIMULATION=true)
    db.transactions.insert_one({
        "user_id": current_user["_id"],
        "type": "mpesa_stk",
        "checkout_request_id": checkout_request_id,
        "phone": phone,
        "amount": req.amount,
        "item": req.item,
        "status": "pending",
        "created_at": datetime.now(timezone.utc),
    })
    if _simulation_enabled():
        background_tasks.add_task(
            simulate_mpesa_completion,
            checkout_request_id,
            str(current_user["_id"]),
            req.amount,
            req.item,
        )
    return {
        "success": True,
        "checkout_request_id": checkout_request_id,
        "message": "STK Push initiated. Awaiting M-Pesa confirmation.",
    }


@router.post("/mpesa/callback")
async def mpesa_callback(request: Request):
    payload = await request.json()
    stk_callback = payload.get("Body", {}).get("stkCallback", {})
    result_code = stk_callback.get("ResultCode")
    checkout_request_id = stk_callback.get("CheckoutRequestID")

    if not checkout_request_id:
        raise HTTPException(status_code=400, detail="Invalid callback payload")

    transaction = db.transactions.find_one({"checkout_request_id": checkout_request_id})
    if not transaction:
        return {"success": False, "message": "Transaction not found"}

    if transaction.get("status") == "completed":
        return {"success": True, "message": "Already processed"}

    if result_code == 0:
        meta_items = stk_callback.get("CallbackMetadata", {}).get("Item", [])
        amount = 0
        receipt = ""
        for item in meta_items:
            name = item.get("Name")
            value = item.get("Value")
            if name == "Amount":
                amount = value
            elif name == "MpesaReceiptNumber":
                receipt = value

        if transaction.get("plan"):
            db.transactions.update_one(
                {"_id": transaction["_id"]},
                {"$set": {"receipt_number": receipt, "callback_amount": amount}},
            )
            deliver_plan_entitlement(transaction)
        else:
            updated = db.transactions.find_one_and_update(
                {"_id": transaction["_id"], "status": {"$ne": "completed"}},
                {
                    "$set": {
                        "status": "completed",
                        "completed_at": datetime.now(timezone.utc),
                        "receipt_number": receipt,
                        "callback_amount": amount,
                    }
                },
            )
            if not updated:
                return {"success": True, "message": "Already processed"}

            credits_to_add = int(amount if amount > 0 else transaction.get("amount", 0))
            db.users.update_one(
                {"_id": ObjectId(transaction["user_id"])},
                {"$inc": {"credits": credits_to_add}},
            )

            db.notifications.insert_one({
                "user_id": ObjectId(transaction["user_id"]),
                "icon": "📱",
                "title": "M-Pesa Payment Received",
                "text": f"Successfully collected KES {amount} (Receipt: {receipt}) for '{transaction.get('item')}'",
                "read": False,
                "created_at": datetime.now(timezone.utc),
            })
    else:
        result_desc = stk_callback.get("ResultDesc", "Transaction failed")
        db.transactions.update_one(
            {"_id": transaction["_id"]},
            {
                "$set": {
                    "status": "failed",
                    "error_description": result_desc,
                    "completed_at": datetime.now(timezone.utc),
                }
            },
        )
        db.notifications.insert_one({
            "user_id": ObjectId(transaction["user_id"]),
            "icon": "⚠️",
            "title": "M-Pesa Payment Failed",
            "text": f"Collection of KES {transaction.get('amount')} for '{transaction.get('item')}' failed: {result_desc}",
            "read": False,
            "created_at": datetime.now(timezone.utc),
        })

    return {"success": True}


@router.post("/card/collect")
async def card_collect(
    req: CardCollectRequest,
    background_tasks: BackgroundTasks,
    current_user: dict = Depends(get_current_user),
):
    if req.amount <= 0:
        raise HTTPException(status_code=400, detail="Amount must be greater than zero.")
    if not _simulation_enabled():
        raise HTTPException(
            status_code=503,
            detail="Direct card terminal collection is not configured. Use Stripe Checkout via Billing & Pricing.",
        )

    checkout_request_id = f"ws_CC_{uuid.uuid4().hex[:16]}"
    db.transactions.insert_one({
        "user_id": current_user["_id"],
        "type": "card_pos",
        "checkout_request_id": checkout_request_id,
        "card_name": req.card_name,
        "amount": req.amount,
        "item": req.item,
        "status": "pending",
        "created_at": datetime.now(timezone.utc),
    })
    background_tasks.add_task(
        simulate_card_completion,
        checkout_request_id,
        str(current_user["_id"]),
        req.amount,
        req.item,
    )
    return {
        "success": True,
        "checkout_request_id": checkout_request_id,
        "message": "Card transaction initiated successfully.",
    }


@router.get("/mpesa/status/{checkout_request_id}")
async def get_mpesa_status(checkout_request_id: str, current_user: dict = Depends(get_current_user)):
    transaction = db.transactions.find_one({
        "checkout_request_id": checkout_request_id,
        "user_id": current_user["_id"],
    })
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")
    return {
        "status": transaction.get("status", "pending"),
        "amount": transaction.get("amount"),
        "item": transaction.get("item"),
    }
