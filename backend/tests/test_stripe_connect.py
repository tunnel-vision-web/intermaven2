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

from routes import affiliates, connect  # noqa: E402
from tests.test_stripe_checkout_webhooks import InMemoryCollection  # noqa: E402


def _fake_db(user_doc, aff_docs=None):
    return SimpleNamespace(
        users=InMemoryCollection([user_doc]),
        affiliates=InMemoryCollection(aff_docs or []),
        affiliate_payouts=InMemoryCollection(),
        transactions=InMemoryCollection(),
    )


def _mock_v2_account(account_id="acct_v2_123", transfers_status="active"):
    return {
        "id": account_id,
        "configuration": {
            "recipient": {
                "capabilities": {
                    "stripe_balance": {
                        "stripe_transfers": {"status": transfers_status}
                    }
                }
            }
        },
    }


def test_create_v2_recipient_account_and_idempotent_reuse(monkeypatch):
    user_id = ObjectId()
    user_doc = {"_id": user_id, "email": "artist@intermaven.io", "first_name": "Nia", "last_name": "K"}
    fake_db = _fake_db(user_doc, [{"_id": ObjectId(), "id": "aff_1", "email": "artist@intermaven.io"}])
    monkeypatch.setattr(connect, "db", fake_db)
    monkeypatch.setattr(connect, "STRIPE_SECRET_KEY", "sk_test_real_mock")

    mock_client = MagicMock()
    mock_client.v2.core.accounts.create.return_value = _mock_v2_account("acct_v2_nia", "pending")
    monkeypatch.setattr(connect.stripe, "StripeClient", MagicMock(return_value=mock_client))

    req = connect.ConnectAccountCreateRequest(country="US")
    res1 = asyncio.run(connect.create_or_get_connected_account(req, user_doc))
    assert res1["success"] is True
    assert res1["account_id"] == "acct_v2_nia"
    assert res1["existing"] is False

    create_kwargs = mock_client.v2.core.accounts.create.call_args.kwargs
    assert create_kwargs["params"]["dashboard"] == "express"
    assert create_kwargs["params"]["configuration"]["recipient"]["capabilities"]["stripe_balance"]["stripe_transfers"]["requested"] is True
    assert create_kwargs["options"]["idempotency_key"] == f"connect_account_{user_id}"

    # Second call returns existing account without calling Stripe create again
    updated_user = fake_db.users.find_one({"_id": user_id})
    res2 = asyncio.run(connect.create_or_get_connected_account(req, updated_user))
    assert res2 == {"success": True, "account_id": "acct_v2_nia", "existing": True}
    assert mock_client.v2.core.accounts.create.call_count == 1
    assert fake_db.affiliates.find_one({"id": "aff_1"})["stripe_account_id"] == "acct_v2_nia"


def test_account_session_and_transfers_capability_guard(monkeypatch):
    user_id = ObjectId()
    user_doc = {"_id": user_id, "email": "artist@intermaven.io", "stripe_connect_account_id": "acct_v2_nia"}
    fake_db = _fake_db(user_doc)
    monkeypatch.setattr(connect, "db", fake_db)
    monkeypatch.setattr(connect, "STRIPE_SECRET_KEY", "sk_test_real_mock")

    mock_client = MagicMock()
    mock_client.v1.account_sessions.create.return_value = SimpleNamespace(client_secret="accs_secret_123")
    mock_client.v2.core.accounts.retrieve.return_value = _mock_v2_account("acct_v2_nia", "pending")
    monkeypatch.setattr(connect.stripe, "StripeClient", MagicMock(return_value=mock_client))

    sess = asyncio.run(connect.create_connect_account_session(user_doc))
    assert sess == {"client_secret": "accs_secret_123", "account_id": "acct_v2_nia"}

    # Transfer must be blocked if stripe_transfers is not active
    with pytest.raises(HTTPException) as exc:
        connect.transfer_to_connected_account(
            account_id="acct_v2_nia",
            amount_cents=2500,
            idempotency_key="idem_tx_1",
        )
    assert exc.value.status_code == 400
    assert mock_client.v1.transfers.create.call_count == 0


def test_affiliate_batch_payout_executes_stripe_transfer_when_active(monkeypatch):
    aff_id = ObjectId()
    aff_doc = {
        "_id": aff_id,
        "id": "aff_stripe_1",
        "email": "partner@intermaven.io",
        "name": "Partner One",
        "payout_method": "stripe",
        "stripe_account_id": "acct_v2_partner",
        "pending_payout": 45.50,
        "paid_payout": 0.0,
    }
    admin_user = {"_id": ObjectId(), "role": "admin", "email": "admin@intermaven.io"}
    fake_db = _fake_db(admin_user, [aff_doc])
    monkeypatch.setattr(affiliates, "db", fake_db)
    monkeypatch.setattr(connect, "db", fake_db)
    monkeypatch.setattr(connect, "STRIPE_SECRET_KEY", "sk_test_real_mock")

    mock_client = MagicMock()
    mock_client.v2.core.accounts.retrieve.return_value = _mock_v2_account("acct_v2_partner", "active")
    mock_client.v1.transfers.create.return_value = SimpleNamespace(id="tr_123")
    monkeypatch.setattr(connect.stripe, "StripeClient", MagicMock(return_value=mock_client))
    monkeypatch.setattr(affiliates, "send_payout_dispatched_notification", MagicMock())

    res = affiliates.execute_batch_payout(affiliates.BatchPayoutRequest(method="auto"), admin_user)
    assert res["affiliates_paid"] == 1
    assert res["total_disbursed_usd"] == 45.5
    mock_client.v1.transfers.create.assert_called_once()
    transfer_kwargs = mock_client.v1.transfers.create.call_args.kwargs
    assert transfer_kwargs["params"]["amount"] == 4550
    assert transfer_kwargs["params"]["destination"] == "acct_v2_partner"
    assert fake_db.affiliates.find_one({"_id": aff_id})["pending_payout"] == 0.0
    assert fake_db.affiliates.find_one({"_id": aff_id})["paid_payout"] == 45.5
