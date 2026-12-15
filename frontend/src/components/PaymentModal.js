import React, { useState, useEffect, useRef } from 'react';
import { X, CreditCard, Smartphone, Globe, CheckCircle2, AlertCircle, Loader2, ShieldCheck } from 'lucide-react';
import { api } from '../App';

function PaymentModal({ isOpen, onClose, plan, defaultPhone = '', isWestern = false, onSuccess, onToast }) {
  const [selectedMethod, setSelectedMethod] = useState(isWestern ? 'stripe' : 'mpesa');
  const [phone, setPhone] = useState(defaultPhone || '');
  const [methodsStatus, setMethodsStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [stkState, setStkState] = useState(null); // null | { checkoutRequestId, message, status }
  const pollTimerRef = useRef(null);

  useEffect(() => {
    if (!isOpen) {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
      setStkState(null);
      setError('');
      setBusy(false);
      return;
    }
    setPhone(defaultPhone || '');
    setSelectedMethod(isWestern ? 'stripe' : 'mpesa');
    setError('');
    setStkState(null);
    api.get('/api/payments/methods')
      .then((res) => setMethodsStatus(res.data || {}))
      .catch(() => setMethodsStatus(null));

    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    };
  }, [isOpen, defaultPhone, isWestern]);

  if (!isOpen || !plan) return null;

  const protocols = [
    {
      id: 'stripe',
      title: 'Card / Apple Pay / Google Pay',
      subtitle: 'Visa, Mastercard, Apple Pay & Google Pay via Stripe',
      icon: CreditCard,
      ready: methodsStatus ? (methodsStatus.stripe || methodsStatus.simulation) : true,
    },
    {
      id: 'mpesa',
      title: 'M-Pesa Express (STK Push)',
      subtitle: 'Instant mobile money prompt to your phone',
      icon: Smartphone,
      ready: methodsStatus ? (methodsStatus.mpesa || methodsStatus.simulation) : true,
    },
    {
      id: 'pesapal',
      title: 'Pesapal (Card & Mobile Money)',
      subtitle: 'Cards, M-Pesa, Airtel Money & local bank rails',
      icon: Globe,
      ready: methodsStatus ? (methodsStatus.pesapal || methodsStatus.simulation) : true,
    },
  ];

  const startPollingStk = (checkoutRequestId) => {
    let attempts = 0;
    if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    pollTimerRef.current = setInterval(async () => {
      attempts += 1;
      try {
        const statusRes = await api.get(`/api/payments/mpesa/status/${encodeURIComponent(checkoutRequestId)}`);
        const st = statusRes.data?.status;
        if (st === 'completed') {
          clearInterval(pollTimerRef.current);
          setStkState({ checkoutRequestId, status: 'completed', message: 'Payment confirmed! Your credits have been added.' });
          setBusy(false);
          if (onToast) onToast('Payment Confirmed!', `${plan.name} activated (+${plan.credits} credits).`, 'success');
          if (onSuccess) await onSuccess();
        } else if (st === 'failed' || attempts >= 18) {
          clearInterval(pollTimerRef.current);
          setStkState({
            checkoutRequestId,
            status: 'failed',
            message: st === 'failed' ? 'M-Pesa payment was cancelled or failed.' : 'Confirmation timed out. Check Billing history in a moment.',
          });
          setBusy(false);
        }
      } catch (err) {
        if (attempts >= 18) {
          clearInterval(pollTimerRef.current);
          setBusy(false);
        }
      }
    }, 2500);
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    setError('');
    if (selectedMethod === 'mpesa' && !phone.trim()) {
      setError('Please enter your M-Pesa phone number (e.g. +254 7XX XXX XXX).');
      return;
    }

    setBusy(true);
    try {
      const res = await api.post('/api/payments/initiate', {
        plan: plan.id,
        amount: plan.price_amount,
        currency: plan.currency || 'KES',
        phone: selectedMethod === 'mpesa' ? phone.trim() : undefined,
        callback_url: `${window.location.origin}/dashboard`,
        method: selectedMethod,
      });

      if (res.data?.mode === 'stk_push' && res.data?.checkout_request_id) {
        setStkState({
          checkoutRequestId: res.data.checkout_request_id,
          status: 'pending',
          message: res.data.message || 'STK Push sent. Enter your M-Pesa PIN on your phone.',
        });
        startPollingStk(res.data.checkout_request_id);
        return;
      }

      if (res.data?.success && res.data?.redirect_url) {
        if (onToast) onToast('Redirecting to secure checkout...', '', '📲');
        window.location.href = res.data.redirect_url;
        return;
      }

      setError(res.data?.message || 'Unable to start checkout session.');
      setBusy(false);
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Payment gateway is currently unavailable.');
      setBusy(false);
    }
  };

  return (
    <div
      className="auth-modal-backdrop"
      onClick={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}
      data-testid="payment-modal-backdrop"
      style={{ zIndex: 1100 }}
    >
      <div
        className="auth-modal"
        data-testid="payment-modal"
        style={{ maxWidth: '480px', width: '94%', padding: '24px' }}
      >
        <button
          type="button"
          className="auth-modal-close"
          onClick={onClose}
          disabled={busy}
          aria-label="Close payment modal"
          data-testid="payment-modal-close"
        >
          <X size={18} />
        </button>

        <div style={{ marginBottom: '18px', paddingRight: '28px' }}>
          <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', color: '#22d3ee', marginBottom: '4px' }}>
            Secure Checkout
          </div>
          <h3 style={{ margin: 0, fontSize: '20px', fontWeight: 700, color: '#f8fafc' }}>
            {plan.name}
          </h3>
          <div style={{ fontSize: '13px', color: '#94a3b8', marginTop: '4px' }}>
            {plan.price_display || `${plan.currency || 'KES'} ${plan.price_amount || ''}`} · +{(plan.credits || 0).toLocaleString()} credits (never expire)
          </div>
        </div>

        {error && (
          <div
            data-testid="payment-modal-error"
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '8px',
              padding: '10px 12px',
              borderRadius: '8px',
              background: 'rgba(239, 68, 68, 0.14)',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              color: '#fca5a5',
              fontSize: '12px',
              marginBottom: '14px',
              lineHeight: 1.4,
            }}
          >
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '1px' }} />
            <span>{error}</span>
          </div>
        )}

        {stkState ? (
          <div
            data-testid="payment-stk-status"
            style={{
              padding: '20px',
              borderRadius: '10px',
              background: stkState.status === 'completed' ? 'rgba(16, 185, 129, 0.12)' : 'rgba(34, 211, 238, 0.08)',
              border: `1px solid ${stkState.status === 'completed' ? 'rgba(16, 185, 129, 0.35)' : 'rgba(34, 211, 238, 0.3)'}`,
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            {stkState.status === 'pending' && <Loader2 size={28} color="#22d3ee" className="spin" />}
            {stkState.status === 'completed' && <CheckCircle2 size={28} color="#10b981" />}
            {stkState.status === 'failed' && <AlertCircle size={28} color="#f87171" />}
            <div style={{ fontSize: '14px', fontWeight: 600, color: '#f8fafc' }}>{stkState.message}</div>
            {stkState.status !== 'pending' && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={onClose}
                style={{ marginTop: '6px' }}
              >
                Done
              </button>
            )}
          </div>
        ) : (
          <form onSubmit={handleCheckout} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ fontSize: '12px', fontWeight: 600, color: '#cbd5e1' }}>
              Select payment protocol
            </div>
            {protocols.map((proto) => {
              const Icon = proto.icon;
              const active = selectedMethod === proto.id;
              return (
                <button
                  key={proto.id}
                  type="button"
                  onClick={() => { setSelectedMethod(proto.id); setError(''); }}
                  data-testid={`payment-method-${proto.id}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '12px 14px',
                    borderRadius: '8px',
                    border: active ? '1.5px solid #22d3ee' : '1px solid rgba(255,255,255,0.1)',
                    background: active ? 'rgba(34, 211, 238, 0.08)' : 'rgba(255,255,255,0.02)',
                    color: '#f8fafc',
                    textAlign: 'left',
                    cursor: 'pointer',
                    width: '100%',
                  }}
                >
                  <Icon size={20} color={active ? '#22d3ee' : '#94a3b8'} style={{ flexShrink: 0 }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '13px', fontWeight: 600 }}>{proto.title}</div>
                    <div style={{ fontSize: '11px', color: '#94a3b8' }}>{proto.subtitle}</div>
                  </div>
                  <span
                    style={{
                      fontSize: '10px',
                      fontWeight: 700,
                      padding: '2px 7px',
                      borderRadius: '999px',
                      background: proto.ready ? 'rgba(16,185,129,0.15)' : 'rgba(245,158,11,0.15)',
                      color: proto.ready ? '#34d399' : '#fbbf24',
                    }}
                  >
                    {methodsStatus?.simulation ? 'Sandbox' : proto.ready ? 'Ready' : 'Setup req.'}
                  </span>
                </button>
              );
            })}

            {selectedMethod === 'mpesa' && (
              <div className="form-group" style={{ marginTop: '4px' }}>
                <label className="form-label">M-Pesa Phone Number</label>
                <input
                  type="tel"
                  className="form-input"
                  placeholder="+254 7XX XXX XXX"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  data-testid="payment-mpesa-phone"
                />
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary"
              disabled={busy}
              data-testid="payment-submit-btn"
              style={{ marginTop: '6px' }}
            >
              {busy ? 'Starting checkout...' : `Pay ${plan.price_display || ''} & Activate`}
            </button>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>
              <ShieldCheck size={13} color="#10b981" />
              <span>Encrypted checkout · Instant credit delivery</span>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default PaymentModal;
