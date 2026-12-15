import asyncio
import sys
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock

from bson import ObjectId

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from routes import billing, payments  # noqa: E402
from tests.test_stripe_checkout_webhooks import InMemoryCollection, _fake_request  # noqa: E402


def _fake_db(user_doc):
    return SimpleNamespace(
        users=InMemoryCollection([user_doc]),
        usage_events=InMemoryCollection(),
        stripe_webhook_events=InMemoryCollection(),
        transactions=InMemoryCollection(),
    )


def test_subscription_checkout_creates_customer_once_and_returns_url(monkeypatch):
    user_id = ObjectId()
    user_doc = {"_id": user_id, "email": "pro@intermaven.io", "first_name": "Pro", "last_name": "User"}
    fake_db = _fake_db(user_doc)
    monkeypatch.setattr(billing, "db", fake_db)
    monkeypatch.setattr(billing, "STRIPE_SECRET_KEY", "sk_test_real_mock")

    mock_client = MagicMock()
    mock_client.v1.customers.create.return_value = SimpleNamespace(id="cus_123")
    mock_client.v1.checkout.sessions.create.return_value = SimpleNamespace(
        id="cs_sub_1", url="https://checkout.stripe.com/c/pay/cs_sub_1"
    )
    monkeypatch.setattr(billing.stripe, "StripeClient", MagicMock(return_value=mock_client))

    req = billing.SubscriptionCheckoutRequest(
        price_id="price_metered_123",
        callback_url="https://intermaven.io/billing",
        idempotency_key="sub_key_1",
    )
    res = asyncio.run(billing.create_subscription_checkout(req, user_doc))

    assert res["success"] is True
    assert res["session_id"] == "cs_sub_1"
    assert fake_db.users.find_one({"_id": user_id})["stripe_customer_id"] == "cus_123"
    sub_kwargs = mock_client.v1.checkout.sessions.create.call_args.kwargs
    assert sub_kwargs["params"]["mode"] == "subscription"
    assert sub_kwargs["params"]["customer"] == "cus_123"
    assert sub_kwargs["options"]["idempotency_key"] == "sub_checkout_sub_key_1"


def test_record_stripe_usage_emits_meter_event_and_persists(monkeypatch):
    user_id = ObjectId()
    user_doc = {"_id": user_id, "email": "pro@intermaven.io", "stripe_customer_id": "cus_123"}
    fake_db = _fake_db(user_doc)
    monkeypatch.setattr(billing, "db", fake_db)
    monkeypatch.setattr(billing, "STRIPE_SECRET_KEY", "sk_test_real_mock")

    mock_client = MagicMock()
    monkeypatch.setattr(billing.stripe, "StripeClient", MagicMock(return_value=mock_client))

    evt_id = billing.record_stripe_usage(user_doc, units=20, identifier="ai_run_abc")
    assert evt_id == "ai_run_abc"
    mock_client.v1.billing.meter_events.create.assert_called_once()
    meter_params = mock_client.v1.billing.meter_events.create.call_args.kwargs["params"]
    assert meter_params["identifier"] == "ai_run_abc"
    assert meter_params["payload"] == {"stripe_customer_id": "cus_123", "value": "20"}
    assert fake_db.usage_events.find_one({"identifier": "ai_run_abc"})["units"] == 20


def test_subscription_webhook_syncs_user_subscription_status(monkeypatch):
    user_id = ObjectId()
    user_doc = {"_id": user_id, "email": "pro@intermaven.io", "stripe_customer_id": "cus_123"}
    fake_db = _fake_db(user_doc)
    monkeypatch.setattr(payments, "db", fake_db)
    monkeypatch.setattr(payments, "STRIPE_SECRET_KEY", "sk_test_real_mock")
    monkeypatch.setenv("STRIPE_WEBHOOK_SECRET", "whsec_test_123")

    event = {
        "id": "evt_sub_updated",
        "type": "customer.subscription.updated",
        "data": {"object": {"id": "sub_123"}},
    }
    monkeypatch.setattr(payments.stripe.Webhook, "construct_event", MagicMock(return_value=event))
    monkeypatch.setattr(
        payments.stripe.Subscription,
        "retrieve",
        MagicMock(return_value={"id": "sub_123", "customer": "cus_123", "status": "active"}),
    )

    res = asyncio.run(payments.stripe_webhook(_fake_request()))
    assert res == {"success": True}
    updated = fake_db.users.find_one({"_id": user_id})
    assert updated["stripe_subscription_id"] == "sub_123"
    assert updated["stripe_subscription_status"] == "active"
