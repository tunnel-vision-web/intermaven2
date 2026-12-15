import asyncio
import sys
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock

import pytest
from bson import ObjectId
from fastapi import HTTPException

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from routes import payments  # noqa: E402


class InMemoryCollection:
    def __init__(self, docs=None):
        self.docs = list(docs or [])

    def _matches(self, doc, query):
        for k, v in query.items():
            val = doc.get(k)
            if isinstance(v, dict):
                if "$ne" in v and val == v["$ne"]:
                    return False
                if "$gt" in v and not (val is not None and val > v["$gt"]):
                    return False
                if "$exists" in v:
                    exists = k in doc
                    if exists != bool(v["$exists"]):
                        return False
            elif val != v:
                return False
        return True

    def find_one(self, query):
        for doc in self.docs:
            if self._matches(doc, query):
                return doc
        return None

    def find(self, query=None):
        return [doc for doc in self.docs if self._matches(doc, query or {})]

    def update_many(self, query, update):
        matched = 0
        for doc in self.find(query):
            matched += 1
            if "$set" in update:
                doc.update(update["$set"])
        return SimpleNamespace(matched_count=matched, modified_count=matched)

    def insert_one(self, doc):
        new_doc = dict(doc)
        new_doc.setdefault("_id", ObjectId())
        self.docs.append(new_doc)
        return SimpleNamespace(inserted_id=new_doc["_id"])

    def update_one(self, query, update, upsert=False):
        doc = self.find_one(query)
        if not doc and upsert:
            doc = {"_id": ObjectId()}
            if "$setOnInsert" in update:
                doc.update(update["$setOnInsert"])
            self.docs.append(doc)
            return SimpleNamespace(matched_count=0, modified_count=1)
        if not doc:
            return SimpleNamespace(matched_count=0, modified_count=0)
        if "$set" in update:
            doc.update(update["$set"])
        if "$inc" in update:
            for k, inc_val in update["$inc"].items():
                doc[k] = doc.get(k, 0) + inc_val
        if "$addToSet" in update:
            for k, spec in update["$addToSet"].items():
                arr = list(doc.get(k, []))
                for item in spec.get("$each", []):
                    if item not in arr:
                        arr.append(item)
                doc[k] = arr
        return SimpleNamespace(matched_count=1, modified_count=1)

    def find_one_and_update(self, query, update):
        doc = self.find_one(query)
        if not doc:
            return None
        if "$set" in update:
            doc.update(update["$set"])
        return doc


def _fake_db(user_id):
    return SimpleNamespace(
        transactions=InMemoryCollection(),
        users=InMemoryCollection([{"_id": user_id, "plan": "free", "credits": 0, "apps": []}]),
        notifications=InMemoryCollection(),
        stripe_webhook_events=InMemoryCollection(),
    )


def _fake_request(body=b"{}", sig="t=1,v1=sig"):
    async def _body():
        return body

    return SimpleNamespace(body=_body, headers={"stripe-signature": sig})


def test_checkout_uses_dynamic_payment_methods_and_client_idempotency(monkeypatch):
    user_id = ObjectId()
    fake_db = _fake_db(user_id)
    monkeypatch.setattr(payments, "db", fake_db)
    monkeypatch.setattr(payments, "STRIPE_SECRET_KEY", "sk_test_real_mock")

    session_create = MagicMock(
        return_value=SimpleNamespace(id="cs_test_123", url="https://checkout.stripe.com/c/pay/cs_test_123")
    )
    monkeypatch.setattr(payments.stripe.checkout.Session, "create", session_create)

    req = payments.PaymentInitiate(
        plan="creator",
        currency="USD",
        callback_url="https://intermaven.io/billing",
        method="stripe",
        idempotency_key="idem_req_1",
    )
    user = {"_id": user_id, "email": "creator@intermaven.io"}

    first = asyncio.run(payments.initiate_payment(req, MagicMock(), user))
    second = asyncio.run(payments.initiate_payment(req, MagicMock(), user))

    assert first["success"] is True
    assert first == second
    assert session_create.call_count == 1
    kwargs = session_create.call_args.kwargs
    assert "payment_method_types" not in kwargs
    assert kwargs["idempotency_key"] == "checkout_session_idem_req_1"


def test_webhook_retrieves_fresh_session_and_deduplicates_events(monkeypatch):
    user_id = ObjectId()
    fake_db = _fake_db(user_id)
    tx_id = ObjectId()
    fake_db.transactions.insert_one({
        "_id": tx_id,
        "user_id": user_id,
        "plan": "creator",
        "currency": "USD",
        "credits_to_add": 1000,
        "status": "pending",
        "stripe_session_id": "cs_test_abc",
        "stripe_currency": "usd",
        "stripe_unit_amount": 1900,
    })

    monkeypatch.setattr(payments, "db", fake_db)
    monkeypatch.setattr(payments, "STRIPE_SECRET_KEY", "sk_test_real_mock")
    monkeypatch.setenv("STRIPE_WEBHOOK_SECRET", "whsec_test_123")

    event = {
        "id": "evt_1",
        "type": "checkout.session.completed",
        "data": {"object": {"id": "cs_test_abc", "metadata": {"transaction_id": str(tx_id)}}},
    }
    monkeypatch.setattr(payments.stripe.Webhook, "construct_event", MagicMock(return_value=event))
    retrieve_mock = MagicMock(
        return_value={
            "id": "cs_test_abc",
            "payment_status": "paid",
            "status": "complete",
            "currency": "usd",
            "amount_total": 1900,
            "metadata": {"transaction_id": str(tx_id)},
        }
    )
    monkeypatch.setattr(payments.stripe.checkout.Session, "retrieve", retrieve_mock)

    res1 = asyncio.run(payments.stripe_webhook(_fake_request()))
    res2 = asyncio.run(payments.stripe_webhook(_fake_request()))

    assert res1 == {"success": True}
    assert res2 == {"success": True, "duplicate": True}
    assert retrieve_mock.call_count == 1
    assert fake_db.users.find_one({"_id": user_id})["credits"] == 1000


def test_webhook_returns_500_when_transaction_not_ready_yet(monkeypatch):
    fake_db = _fake_db(ObjectId())
    monkeypatch.setattr(payments, "db", fake_db)
    monkeypatch.setattr(payments, "STRIPE_SECRET_KEY", "sk_test_real_mock")
    monkeypatch.setenv("STRIPE_WEBHOOK_SECRET", "whsec_test_123")

    event = {
        "id": "evt_early",
        "type": "checkout.session.completed",
        "data": {"object": {"id": "cs_early", "metadata": {"transaction_id": str(ObjectId())}}},
    }
    monkeypatch.setattr(payments.stripe.Webhook, "construct_event", MagicMock(return_value=event))

    with pytest.raises(HTTPException) as exc:
        asyncio.run(payments.stripe_webhook(_fake_request()))
    assert exc.value.status_code == 500
    assert fake_db.stripe_webhook_events.find_one({"event_id": "evt_early"}) is None


def test_older_failure_event_cannot_overwrite_completed_transaction(monkeypatch):
    user_id = ObjectId()
    fake_db = _fake_db(user_id)
    tx_id = ObjectId()
    fake_db.transactions.insert_one({
        "_id": tx_id,
        "user_id": user_id,
        "plan": "creator",
        "currency": "USD",
        "credits_to_add": 1000,
        "status": "completed",
        "stripe_session_id": "cs_done",
        "stripe_currency": "usd",
        "stripe_unit_amount": 1900,
    })

    monkeypatch.setattr(payments, "db", fake_db)
    monkeypatch.setattr(payments, "STRIPE_SECRET_KEY", "sk_test_real_mock")
    monkeypatch.setenv("STRIPE_WEBHOOK_SECRET", "whsec_test_123")

    event = {
        "id": "evt_late_fail",
        "type": "checkout.session.async_payment_failed",
        "data": {"object": {"id": "cs_done", "metadata": {"transaction_id": str(tx_id)}}},
    }
    monkeypatch.setattr(payments.stripe.Webhook, "construct_event", MagicMock(return_value=event))
    monkeypatch.setattr(
        payments.stripe.checkout.Session,
        "retrieve",
        MagicMock(
            return_value={
                "id": "cs_done",
                "payment_status": "unpaid",
                "status": "open",
                "currency": "usd",
                "amount_total": 1900,
                "metadata": {"transaction_id": str(tx_id)},
            }
        ),
    )

    res = asyncio.run(payments.stripe_webhook(_fake_request()))
    assert res == {"success": True}
    assert fake_db.transactions.find_one({"_id": tx_id})["status"] == "completed"


def test_webhook_rejects_mismatched_amount(monkeypatch):
    user_id = ObjectId()
    fake_db = _fake_db(user_id)
    tx_id = ObjectId()
    fake_db.transactions.insert_one({
        "_id": tx_id,
        "user_id": user_id,
        "plan": "creator",
        "currency": "USD",
        "credits_to_add": 1000,
        "status": "pending",
        "stripe_session_id": "cs_mismatch",
        "stripe_currency": "usd",
        "stripe_unit_amount": 1900,
    })

    monkeypatch.setattr(payments, "db", fake_db)
    monkeypatch.setattr(payments, "STRIPE_SECRET_KEY", "sk_test_real_mock")
    monkeypatch.setenv("STRIPE_WEBHOOK_SECRET", "whsec_test_123")

    event = {
        "id": "evt_mismatch",
        "type": "checkout.session.completed",
        "data": {"object": {"id": "cs_mismatch", "metadata": {"transaction_id": str(tx_id)}}},
    }
    monkeypatch.setattr(payments.stripe.Webhook, "construct_event", MagicMock(return_value=event))
    monkeypatch.setattr(
        payments.stripe.checkout.Session,
        "retrieve",
        MagicMock(
            return_value={
                "id": "cs_mismatch",
                "payment_status": "paid",
                "status": "complete",
                "currency": "usd",
                "amount_total": 100,
                "metadata": {"transaction_id": str(tx_id)},
            }
        ),
    )

    with pytest.raises(HTTPException) as exc:
        asyncio.run(payments.stripe_webhook(_fake_request()))
    assert exc.value.status_code == 400
    assert fake_db.users.find_one({"_id": user_id})["credits"] == 0
