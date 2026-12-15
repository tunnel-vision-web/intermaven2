import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth, api } from '../App';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { INTERMAVEN_LOGO } from '../imageRegistry';
import { INTERMAVEN_PERSONAS, getPersonaMeta } from '../data/personasCatalog';
import { getPostAuthRedirect } from '../utils/authRedirect';

const TOOL_LABELS = {
  brandkit: 'Brand Kit AI',
  social: 'Social AI',
  crm: 'Smart CRM',
  smartcrm: 'Smart CRM',
  musicbio: 'EPK Builder',
  syncpitch: 'Sync Pitch',
  bizpitch: 'Biz Pitch',
};

function AuthFormContent({ onSuccess }) {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const preselectedTool =
    location.state?.preselectedApp ||
    (typeof window !== 'undefined' ? new URLSearchParams(location.search).get('tool') : null);
  const preselectedToolLabel = preselectedTool ? (TOOL_LABELS[preselectedTool] || preselectedTool) : null;

  const [isLogin, setIsLogin] = useState(true);
  const [authSubMode, setAuthSubMode] = useState(null); // null | 'forgot' | 'reset'
  const [resetToken, setResetToken] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [logoLoaded, setLogoLoaded] = useState(true);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [formError, setFormError] = useState('');

  const rawPendingPersona =
    (typeof window !== 'undefined' &&
      (new URLSearchParams(location.search).get('persona') ||
        localStorage.getItem('intermaven_pending_persona'))) ||
    'founder';
  const pendingPersona = INTERMAVEN_PERSONAS.some((p) => p.key === rawPendingPersona)
    ? rawPendingPersona
    : 'founder';

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    phone: '',
    persona: pendingPersona,
    portal: getPersonaMeta(pendingPersona).portal,
  });

  useEffect(() => {
    setPasswordError('');
    setFormError('');
  }, [isLogin]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const urlMode = params.get('mode');
    const urlToken = params.get('token');
    if (urlMode === 'reset' && urlToken) {
      setIsLogin(true);
      setAuthSubMode('reset');
      setResetToken(urlToken);
      return;
    }
    if (urlMode === 'register' || location.state?.mode === 'register') {
      setIsLogin(false);
      setAuthSubMode(null);
    } else if (urlMode === 'signin' || location.state?.mode === 'signin') {
      setIsLogin(true);
      setAuthSubMode(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state, location.search]);

  const switchTab = (toLogin) => {
    setIsLogin(toLogin);
    setAuthSubMode(null);
    setFormError('');
    setInfoMessage('');
    setPasswordError('');
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    if (name === 'password') {
      setPasswordError('');
    }
    setFormError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setPasswordError('');
    setFormError('');
    setInfoMessage('');

    if (authSubMode === 'forgot') {
      if (!formData.email.trim()) {
        setFormError('Email is required');
        return;
      }
      setLoading(true);
      try {
        const res = await api.post('/api/auth/forgot-password', { email: formData.email.trim() });
        setInfoMessage(
          res.data?.message ||
            'If an account with that email exists, a password reset link has been sent.'
        );
      } catch (err) {
        setFormError(err.response?.data?.detail || 'Unable to process password reset request.');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (authSubMode === 'reset') {
      if (formData.password.length < 8) {
        setPasswordError('Password must be at least 8 characters');
        return;
      }
      if (formData.password !== formData.confirm_password) {
        setPasswordError('Passwords do not match');
        return;
      }
      setLoading(true);
      try {
        const res = await api.post('/api/auth/reset-password', {
          token: resetToken,
          new_password: formData.password,
        });
        setInfoMessage(res.data?.message || 'Password has been reset. You can now sign in.');
        setAuthSubMode(null);
        setIsLogin(true);
        setFormData({ ...formData, password: '', confirm_password: '' });
      } catch (err) {
        setFormError(err.response?.data?.detail || 'Invalid or expired reset token.');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!isLogin) {
      if (!formData.email.trim()) {
        setFormError('Email is required');
        return;
      }
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email.trim())) {
        setFormError('Please enter a valid email address');
        return;
      }
      if (formData.password.length < 8) {
        setPasswordError('Password must be at least 8 characters');
        return;
      }
      if (!acceptedTerms) {
        setFormError('Please agree to the Terms and Privacy Policy to create an account.');
        return;
      }
    } else {
      if (!formData.email.trim()) {
        setFormError('Email is required');
        return;
      }
      if (!formData.password.trim()) {
        setFormError('Password is required');
        return;
      }
    }

    setLoading(true);
    try {
      const resolvedPrimaryPersona =
        formData.persona && formData.persona !== 'guide_me' ? formData.persona : 'founder';
      const result = isLogin
        ? await login(formData.email.trim(), formData.password)
        : await register({
            ...formData,
            roles: [resolvedPrimaryPersona],
            persona: resolvedPrimaryPersona,
            email: formData.email.trim(),
            terms_accepted: acceptedTerms,
            privacy_accepted: acceptedTerms,
            refund_accepted: acceptedTerms,
          });

      if (result.success) {
        if (onSuccess) {
          onSuccess();
        } else {
          const redirect = getPostAuthRedirect(location);
          navigate(redirect, { replace: true });
        }
      } else {
        setFormError(result.error || (isLogin ? 'Sign in failed' : 'Registration failed'));
      }
    } catch (error) {
      console.error('Auth error:', error);
      setFormError('An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const renderHeaderCopy = () => {
    if (authSubMode === 'forgot') {
      return {
        title: 'Reset your password',
        subtitle: "Enter your account email and we'll send you a reset link.",
      };
    }
    if (authSubMode === 'reset') {
      return {
        title: 'Set a new password',
        subtitle: 'Choose a strong password of at least 8 characters.',
      };
    }
    if (isLogin) {
      return {
        title: 'Welcome back',
        subtitle: 'Sign in to your Intermaven account.',
      };
    }
    return {
      title: 'Create your free account',
      subtitle: '150 free credits, valid 90 days. No card needed.',
    };
  };

  const { title, subtitle } = renderHeaderCopy();

  return (
    <>
      <div className="auth-header">
        {!isLogin && !authSubMode && preselectedToolLabel && (
          <div
            data-testid="auth-next-tool"
            style={{
              display: 'inline-block',
              marginBottom: '10px',
              padding: '4px 10px',
              borderRadius: '999px',
              fontSize: '11px',
              fontWeight: 700,
              color: '#22d3ee',
              background: 'rgba(34, 211, 238, 0.12)',
              border: '1px solid rgba(34, 211, 238, 0.25)',
            }}
          >
            Next: {preselectedToolLabel}
          </div>
        )}
        <div className={`auth-logo ${logoLoaded ? 'has-image' : ''}`}>
          {logoLoaded ? (
            <img
              src={INTERMAVEN_LOGO}
              alt="Intermaven"
              className="auth-logo-image"
              onError={() => setLogoLoaded(false)}
            />
          ) : null}
          <span className="auth-logo-text">INTER<span>MAVEN</span></span>
        </div>
      </div>

      <div className="auth-body">
        <h1 className="auth-title">{title}</h1>
        <p className="auth-subtitle">{subtitle}</p>

        {!authSubMode && (
          <div className="auth-tabs">
            <button
              type="button"
              className={`auth-tab ${isLogin ? 'active' : ''}`}
              onClick={() => switchTab(true)}
              data-testid="login-tab"
            >
              Sign In
            </button>
            <button
              type="button"
              className={`auth-tab ${!isLogin ? 'active' : ''}`}
              onClick={() => switchTab(false)}
              data-testid="register-tab"
            >
              Create Account
            </button>
          </div>
        )}

        {infoMessage && (
          <div
            data-testid="form-info-banner"
            style={{
              padding: '10px 12px',
              marginBottom: '16px',
              backgroundColor: 'rgba(16, 185, 129, 0.12)',
              border: '1px solid rgba(16, 185, 129, 0.35)',
              borderRadius: 'var(--r)',
              color: '#34d399',
              fontSize: '13px',
            }}
          >
            {infoMessage}
          </div>
        )}

        {formError && (
          <div
            className="form-error-banner"
            data-testid="form-error-banner"
            style={{
              padding: '10px 12px',
              marginBottom: '16px',
              backgroundColor: 'rgba(220, 38, 38, 0.1)',
              border: '1px solid rgba(220, 38, 38, 0.3)',
              borderRadius: 'var(--r)',
              color: '#ff6b6b',
              fontSize: '13px',
            }}
          >
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {authSubMode === 'forgot' ? (
            <>
              <div className="form-group">
                <label className="form-label">Account Email</label>
                <div className="form-input-icon">
                  <Mail className="icon" size={16} />
                  <input
                    type="email"
                    name="email"
                    autoComplete="email"
                    className="form-input"
                    placeholder="you@example.com"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    data-testid="forgot-email-input"
                  />
                </div>
              </div>
              <button type="submit" className="btn btn-primary" disabled={loading} data-testid="forgot-submit-button">
                {loading ? <span className="spinner"></span> : 'Send Reset Link →'}
              </button>
              <div style={{ marginTop: '12px', textAlign: 'center' }}>
                <button
                  type="button"
                  onClick={() => {
                    setAuthSubMode(null);
                    setFormError('');
                    setInfoMessage('');
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#9ca3af',
                    fontSize: '13px',
                    cursor: 'pointer',
                    textDecoration: 'underline',
                  }}
                >
                  Back to Sign in
                </button>
              </div>
            </>
          ) : authSubMode === 'reset' ? (
            <>
              <div className="form-group">
                <label className="form-label">New Password (min 8 chars)</label>
                <div className="form-input-icon password-field">
                  <Lock className="icon" size={16} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    autoComplete="new-password"
                    className={`form-input ${passwordError ? 'error' : ''}`}
                    placeholder="New password"
                    value={formData.password}
                    onChange={handleChange}
                    required
                    minLength={8}
                    data-testid="reset-password-input"
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    data-testid="reset-password-toggle"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Confirm New Password</label>
                <div className="form-input-icon password-field">
                  <Lock className="icon" size={16} />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    name="confirm_password"
                    autoComplete="new-password"
                    className={`form-input ${passwordError ? 'error' : ''}`}
                    placeholder="Confirm new password"
                    value={formData.confirm_password}
                    onChange={handleChange}
                    required
                    minLength={8}
                    data-testid="reset-confirm-password-input"
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    data-testid="reset-confirm-password-toggle"
                    aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                  >
                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {passwordError && (
                  <div style={{ color: '#ff6b6b', fontSize: '12px', marginTop: '6px' }}>{passwordError}</div>
                )}
              </div>
              <button type="submit" className="btn btn-primary" disabled={loading} data-testid="reset-submit-button">
                {loading ? <span className="spinner"></span> : 'Reset Password →'}
              </button>
              <div style={{ marginTop: '12px', textAlign: 'center' }}>
                <button
                  type="button"
                  onClick={() => {
                    setAuthSubMode(null);
                    setFormError('');
                    setInfoMessage('');
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#9ca3af',
                    fontSize: '13px',
                    cursor: 'pointer',
                    textDecoration: 'underline',
                  }}
                >
                  Back to Sign in
                </button>
              </div>
            </>
          ) : isLogin ? (
            <>
              <div className="form-group">
                <label className="form-label">Email</label>
                <div className="form-input-icon">
                  <Mail className="icon" size={16} />
                  <input
                    type="email"
                    name="email"
                    autoComplete="email"
                    className="form-input"
                    placeholder="you@example.com"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    data-testid="email-input"
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Password</label>
                <div className="form-input-icon password-field">
                  <Lock className="icon" size={16} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    autoComplete="current-password"
                    className="form-input"
                    placeholder="Your password"
                    value={formData.password}
                    onChange={handleChange}
                    required
                    data-testid="password-input"
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    data-testid="password-toggle"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '6px' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthSubMode('forgot');
                      setFormError('');
                      setInfoMessage('');
                    }}
                    data-testid="forgot-password-link"
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#10b981',
                      fontSize: '12px',
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  >
                    Forgot password?
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading}
                data-testid="submit-button"
              >
                {loading ? <span className="spinner"></span> : 'Sign in →'}
              </button>
            </>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label">Email</label>
                <div className="form-input-icon">
                  <Mail className="icon" size={16} />
                  <input
                    type="email"
                    name="email"
                    autoComplete="email"
                    className="form-input"
                    placeholder="you@example.com"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    data-testid="email-input"
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Password</label>
                <div className="form-input-icon password-field">
                  <Lock className="icon" size={16} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    autoComplete="new-password"
                    className={`form-input ${passwordError ? 'error' : ''}`}
                    placeholder="At least 8 characters"
                    value={formData.password}
                    onChange={handleChange}
                    required
                    minLength={8}
                    data-testid="password-input"
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    data-testid="password-toggle"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                <div style={{ fontSize: '11px', color: 'rgba(255, 255, 255, 0.5)', marginTop: '4px' }}>
                  At least 8 characters.
                </div>
                {passwordError && (
                  <div
                    className="form-error"
                    data-testid="password-error"
                    style={{ color: '#ff6b6b', fontSize: '12px', marginTop: '4px' }}
                  >
                    {passwordError}
                  </div>
                )}
              </div>

              <label
                htmlFor="terms-checkbox-field"
                style={{
                  display: 'flex',
                  gap: '8px',
                  alignItems: 'flex-start',
                  fontSize: '12px',
                  color: 'rgba(255, 255, 255, 0.75)',
                  cursor: 'pointer',
                  lineHeight: '1.4',
                }}
              >
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  data-testid="terms-checkbox"
                  id="terms-checkbox-field"
                  style={{ marginTop: '3px', cursor: 'pointer' }}
                />
                <span>
                  I agree to the{' '}
                  <a
                    href="/terms"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: '#10b981', textDecoration: 'underline' }}
                  >
                    Terms
                  </a>{' '}
                  and{' '}
                  <a
                    href="/privacy"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: '#10b981', textDecoration: 'underline' }}
                  >
                    Privacy Policy
                  </a>
                  .
                </span>
              </label>

              <div
                style={{
                  fontSize: '12px',
                  color: 'rgba(255, 255, 255, 0.55)',
                  lineHeight: '1.4',
                }}
              >
                One account works across Intermaven, TuneMavens, TuneStream and SyncMavens.
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading || !acceptedTerms}
                data-testid="submit-button"
              >
                {loading ? <span className="spinner"></span> : 'Create account'}
              </button>
            </div>
          )}
        </form>

        {!authSubMode && (
          <div className="auth-link">
            {isLogin ? (
              <>
                Don&apos;t have an account?{' '}
                <button type="button" onClick={() => switchTab(false)}>
                  Start free
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button type="button" onClick={() => switchTab(true)}>
                  Log in
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </>
  );
}

export default AuthFormContent;
