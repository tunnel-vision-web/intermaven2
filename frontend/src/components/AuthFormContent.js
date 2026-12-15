import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth, api } from '../App';
import { Mail, Lock, User, Phone, Eye, EyeOff, Sparkles } from 'lucide-react';
import { INTERMAVEN_LOGO } from '../imageRegistry';
import { useRegion } from '../RegionContext';
import { INTERMAVEN_PERSONAS, getPersonaMeta } from '../data/personasCatalog';
import { getPostAuthRedirect } from '../utils/authRedirect';

const WESTERN_COUNTRIES = [
  'US', 'CA', 'GB', 'IE', 'AU', 'NZ', 'FR', 'DE', 'IT', 'ES', 'NL', 'BE',
  'SE', 'NO', 'FI', 'DK', 'AT', 'CH', 'PT', 'PL', 'CZ', 'HU', 'GR',
];

function AuthFormContent({ onSuccess }) {
  const { login, register } = useAuth();
  const region = useRegion();
  const country = region ? region.country : 'KE';
  const isWestern = WESTERN_COUNTRIES.includes(country?.toUpperCase());
  const navigate = useNavigate();
  const location = useLocation();

  const [isLogin, setIsLogin] = useState(true);
  const [authSubMode, setAuthSubMode] = useState(null); // null | 'forgot' | 'reset'
  const [resetToken, setResetToken] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [logoLoaded, setLogoLoaded] = useState(true);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [acceptedPolicies, setAcceptedPolicies] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [formError, setFormError] = useState('');
  const [registerStep, setRegisterStep] = useState(1);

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
    confirm_password: '',
    first_name: '',
    last_name: '',
    phone: '',
    persona: pendingPersona,
    portal: getPersonaMeta(pendingPersona).portal,
  });
  const [selectedRoles, setSelectedRoles] = useState([pendingPersona]);
  const [aiGoalText, setAiGoalText] = useState('');
  const [aiDetectLoading, setAiDetectLoading] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState([]);
  const [aiGuideMessage, setAiGuideMessage] = useState('');

  useEffect(() => {
    setRegisterStep(1);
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
    if (name === 'persona') {
      if (value === 'guide_me') {
        setFormData({ ...formData, persona: 'guide_me', portal: 'business' });
        setSelectedRoles((prev) => prev.filter((r) => r !== 'guide_me'));
      } else {
        const meta = getPersonaMeta(value);
        setFormData({ ...formData, persona: value, portal: meta.portal });
        setSelectedRoles((prev) => [value, ...prev.filter((r) => r !== value && r !== 'guide_me')]);
      }
    } else {
      setFormData({ ...formData, [name]: value });
    }
    if (name === 'password' || name === 'confirm_password') {
      setPasswordError('');
    }
    setFormError('');
  };

  const handleStep1Next = () => {
    if (!formData.first_name.trim()) {
      setFormError('First name is required');
      return;
    }
    if (!formData.last_name.trim()) {
      setFormError('Last name is required');
      return;
    }
    if (!formData.email.trim()) {
      setFormError('Email is required');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email.trim())) {
      setFormError('Please enter a valid email address');
      return;
    }
    setRegisterStep(2);
  };

  const handleStep2Next = () => {
    if (formData.password.length < 8) {
      setPasswordError('Password must be at least 8 characters');
      return;
    }
    if (formData.password !== formData.confirm_password) {
      setPasswordError('Passwords do not match');
      return;
    }
    setRegisterStep(3);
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

    if (!isLogin && registerStep < 3) {
      if (registerStep === 1) handleStep1Next();
      else if (registerStep === 2) handleStep2Next();
      return;
    }

    if (!isLogin) {
      if (!formData.first_name.trim()) {
        setFormError('First name is required');
        return;
      }
      if (!formData.email.trim()) {
        setFormError('Email is required');
        return;
      }
      if (formData.password.length < 8) {
        setPasswordError('Password must be at least 8 characters');
        return;
      }
      if (formData.password !== formData.confirm_password) {
        setPasswordError('Passwords do not match');
        return;
      }
      if (!acceptedTerms || !acceptedPolicies) {
        setFormError('You must read and accept all required legal policies to create an account.');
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
      const validSelectedRoles = selectedRoles.filter((r) => r && r !== 'guide_me');
      const resolvedPrimaryPersona =
        validSelectedRoles[0] ||
        (formData.persona && formData.persona !== 'guide_me' ? formData.persona : 'founder');
      const result = isLogin
        ? await login(formData.email.trim(), formData.password)
        : await register({
            ...formData,
            roles: validSelectedRoles.length > 0 ? validSelectedRoles : [resolvedPrimaryPersona],
            persona: resolvedPrimaryPersona,
            email: formData.email.trim(),
            terms_accepted: acceptedTerms,
            privacy_accepted: acceptedTerms,
            refund_accepted: acceptedPolicies,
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
      title: 'Create your account',
      subtitle: 'Join African creatives and businesses building with Intermaven.',
    };
  };

  const { title, subtitle } = renderHeaderCopy();

  return (
    <>
      <div className="auth-header">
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
            <>
              {/* Step indicator */}
              <div
                className="wizard-indicators"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '20px',
                  padding: '10px 12px',
                  backgroundColor: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: 'var(--r)',
                }}
              >
                {[
                  { step: 1, label: 'Profile' },
                  { step: 2, label: 'Security' },
                  { step: 3, label: 'Review' },
                ].map((item, idx) => (
                  <React.Fragment key={item.step}>
                    {idx > 0 && (
                      <div
                        style={{
                          flex: '1',
                          height: '1px',
                          margin: '0 8px',
                          backgroundColor: 'rgba(255, 255, 255, 0.1)',
                        }}
                      />
                    )}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <div
                        style={{
                          width: '20px',
                          height: '20px',
                          borderRadius: 'var(--r)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '11px',
                          fontWeight: 'bold',
                          backgroundColor:
                            registerStep >= item.step ? '#10b981' : 'rgba(255, 255, 255, 0.1)',
                          color: registerStep >= item.step ? '#ffffff' : 'rgba(255, 255, 255, 0.5)',
                        }}
                      >
                        {item.step}
                      </div>
                      <span style={{ fontSize: '11px', fontWeight: '600', color: 'rgba(255, 255, 255, 0.8)' }}>
                        {item.label}
                      </span>
                    </div>
                  </React.Fragment>
                ))}
              </div>

              {/* STEP 1: PROFILE DETAILS */}
              {registerStep === 1 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">First Name</label>
                      <div className="form-input-icon">
                        <User className="icon" size={16} />
                        <input
                          type="text"
                          name="first_name"
                          autoComplete="given-name"
                          className="form-input"
                          placeholder="Amara"
                          value={formData.first_name}
                          onChange={handleChange}
                          required
                          data-testid="first-name-input"
                        />
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Last Name</label>
                      <input
                        type="text"
                        name="last_name"
                        autoComplete="family-name"
                        className="form-input"
                        placeholder="Diallo"
                        value={formData.last_name}
                        onChange={handleChange}
                        required
                        data-testid="last-name-input"
                      />
                    </div>
                  </div>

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
                    <label className="form-label">
                      {isWestern ? 'Phone (WhatsApp)' : 'Phone (M-Pesa & WhatsApp)'}
                    </label>
                    <div className="form-input-icon">
                      <Phone className="icon" size={16} />
                      <input
                        type="tel"
                        name="phone"
                        autoComplete="tel"
                        className="form-input"
                        placeholder={isWestern ? '+1 (555) 000-0000' : '+254 7XX XXX XXX'}
                        value={formData.phone}
                        onChange={handleChange}
                        data-testid="phone-input"
                      />
                    </div>
                    <div
                      className="form-hint"
                      style={{ fontSize: '11px', color: 'rgba(255, 255, 255, 0.4)', marginTop: '4px' }}
                    >
                      {isWestern
                        ? 'Used for payment and WhatsApp notifications'
                        : 'Used for M-Pesa payments and WhatsApp notifications'}
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Your Seat / Persona</label>
                    <select
                      name="persona"
                      className="form-input"
                      value={formData.persona}
                      onChange={handleChange}
                      data-testid="persona-select"
                      style={{ background: '#0d1117', color: '#e6edf3' }}
                    >
                      <optgroup label="Business & Enterprise (Intermaven)">
                        {INTERMAVEN_PERSONAS.map((p) => (
                          <option key={p.key} value={p.key}>
                            {p.label} — {p.subtitle}
                          </option>
                        ))}
                      </optgroup>
                      <option value="guide_me">
                        ✦ Guide me — Let Maven AI recommend my persona
                      </option>
                    </select>
                  </div>

                  {/* Maven AI Persona Guide / Multi-Persona Detection Assistant */}
                  <div
                    style={{
                      padding: '10px',
                      borderRadius: '8px',
                      background: formData.persona === 'guide_me' ? 'rgba(34,211,238,0.12)' : 'rgba(34,211,238,0.06)',
                      border: formData.persona === 'guide_me' ? '1px solid rgba(34,211,238,0.55)' : '1px solid rgba(34,211,238,0.25)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 600, color: '#22d3ee', marginBottom: '6px' }}>
                      <Sparkles size={13} />
                      <span>
                        {formData.persona === 'guide_me'
                          ? 'Maven AI Guide — Tell me what you do and I will pick for you'
                          : 'Do you wear multiple hats? (Optional AI Assist)'}
                      </span>
                    </div>
                    {formData.persona === 'guide_me' && (
                      <div style={{ fontSize: '11px', color: '#cbd5e1', marginBottom: '8px', lineHeight: 1.4 }}>
                        Share your business, role, or goals below — Maven AI will recommend your best-fit Intermaven persona(s) and workspace tools.
                      </div>
                    )}
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <input
                        type="text"
                        className="form-input"
                        placeholder={
                          formData.persona === 'guide_me'
                            ? 'e.g. I run a retail shop and want POS + customer email outreach...'
                            : 'e.g. I run an agency and also invest in startups...'
                        }
                        value={aiGoalText}
                        onChange={(e) => setAiGoalText(e.target.value)}
                        style={{ fontSize: '12px', flex: 1 }}
                      />
                      <button
                        type="button"
                        disabled={aiDetectLoading || !aiGoalText.trim()}
                        onClick={async () => {
                          setAiDetectLoading(true);
                          setAiGuideMessage('');
                          try {
                            const res = await api.post('/api/ai/detect-personas', {
                              text: aiGoalText.trim(),
                              current_roles: selectedRoles.filter((r) => r !== 'guide_me'),
                              context: formData.persona === 'guide_me' ? 'guided_onboarding' : 'onboarding',
                            });
                            const sug = res.data?.suggestions || [];
                            setAiSuggestions(sug);
                            if (sug.length > 0) {
                              const recommendedKeys = sug.map((s) => s.role);
                              setSelectedRoles((prev) => [
                                ...new Set([
                                  ...prev.filter((r) => r !== 'guide_me'),
                                  ...recommendedKeys,
                                ]),
                              ]);
                              if (formData.persona === 'guide_me') {
                                setAiGuideMessage(
                                  `Maven AI recommends ${getPersonaMeta(recommendedKeys[0]).label} as your primary persona. You can adjust below or continue.`
                                );
                              }
                            } else {
                              setAiGuideMessage(
                                'Maven AI could not match a specific persona yet — try mentioning if you are a founder, merchant/retailer, agency, corporate brand, investor, or affiliate partner.'
                              );
                            }
                          } catch (err) {
                            console.error('AI persona detection failed:', err);
                            setAiGuideMessage('Maven AI is temporarily unavailable. You can pick a persona above or continue with Founders & SMEs.');
                          } finally {
                            setAiDetectLoading(false);
                          }
                        }}
                        style={{
                          padding: '6px 10px',
                          borderRadius: '6px',
                          border: 'none',
                          background: '#06b6d4',
                          color: '#fff',
                          fontSize: '11px',
                          fontWeight: 700,
                          cursor: aiDetectLoading ? 'wait' : 'pointer',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {aiDetectLoading ? '...' : formData.persona === 'guide_me' ? 'Ask Maven' : 'Detect'}
                      </button>
                    </div>
                    {aiGuideMessage && (
                      <div style={{ marginTop: '8px', fontSize: '11px', color: '#67e8f9', lineHeight: 1.4 }}>
                        {aiGuideMessage}
                      </div>
                    )}
                    {aiSuggestions.length > 0 && (
                      <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        {aiSuggestions.map((s) => {
                          const checked = selectedRoles.includes(s.role);
                          return (
                            <label key={s.role} style={{ display: 'flex', alignItems: 'flex-start', gap: '6px', fontSize: '11px', color: '#cbd5e1', cursor: 'pointer' }}>
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => {
                                  setSelectedRoles((prev) =>
                                    checked
                                      ? prev.filter((r) => r !== s.role)
                                      : [...prev.filter((r) => r !== 'guide_me'), s.role]
                                  );
                                }}
                              />
                              <span>
                                <strong>{getPersonaMeta(s.role).shortLabel}</strong>: {s.reason}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleStep1Next}
                    style={{ marginTop: '8px' }}
                    data-testid="register-step1-next"
                  >
                    Next Step →
                  </button>
                </div>
              )}

              {/* STEP 2: CREDENTIALS & PORTAL */}
              {registerStep === 2 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div className="form-group">
                    <label className="form-label">Password</label>
                    <div className="form-input-icon password-field">
                      <Lock className="icon" size={16} />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        name="password"
                        autoComplete="new-password"
                        className={`form-input ${passwordError ? 'error' : ''}`}
                        placeholder="Min 8 characters"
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
                  </div>

                  <div className="form-group">
                    <label className="form-label">Confirm Password</label>
                    <div className="form-input-icon password-field">
                      <Lock className="icon" size={16} />
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        name="confirm_password"
                        autoComplete="new-password"
                        className={`form-input ${passwordError ? 'error' : ''}`}
                        placeholder="Confirm your password"
                        value={formData.confirm_password}
                        onChange={handleChange}
                        required
                        minLength={8}
                        data-testid="confirm-password-input"
                      />
                      <button
                        type="button"
                        className="password-toggle"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        data-testid="confirm-password-toggle"
                        aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                      >
                        {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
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

                  <div className="form-group">
                    <label className="form-label">Portal</label>
                    <select
                      name="portal"
                      className="form-select"
                      value={formData.portal}
                      onChange={handleChange}
                      data-testid="portal-select"
                    >
                      <option value="music">Music & Creative</option>
                      <option value="business">Business</option>
                    </select>
                  </div>

                  <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setRegisterStep(1)}
                      style={{ flex: '1' }}
                    >
                      ← Back
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={handleStep2Next}
                      style={{ flex: '1' }}
                      data-testid="register-step2-next"
                    >
                      Next Step →
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 3: SUMMARY, REQUIRED LEGAL CHECKBOXES & SUBMIT */}
              {registerStep === 3 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div
                    className="summary-card"
                    style={{
                      padding: '12px 14px',
                      backgroundColor: 'rgba(255, 255, 255, 0.03)',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                      borderRadius: 'var(--r)',
                      fontSize: '13px',
                      lineHeight: '1.6',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                    }}
                  >
                    <div
                      style={{
                        fontWeight: 'bold',
                        color: 'rgba(255, 255, 255, 0.9)',
                        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                        paddingBottom: '4px',
                      }}
                    >
                      Confirm Details
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'rgba(255, 255, 255, 0.5)' }}>Name:</span>
                      <span style={{ color: '#ffffff' }}>
                        {formData.first_name} {formData.last_name}
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'rgba(255, 255, 255, 0.5)' }}>Email:</span>
                      <span style={{ color: '#ffffff' }}>{formData.email}</span>
                    </div>
                    {formData.phone && (
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'rgba(255, 255, 255, 0.5)' }}>Phone:</span>
                        <span style={{ color: '#ffffff' }}>{formData.phone}</span>
                      </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'rgba(255, 255, 255, 0.5)' }}>Selected Portal:</span>
                      <span style={{ color: '#ffffff', textTransform: 'capitalize' }}>
                        {formData.portal} Portal
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <label
                      htmlFor="terms-checkbox-field"
                      style={{
                        display: 'flex',
                        gap: '8px',
                        alignItems: 'flex-start',
                        fontSize: '12px',
                        color: 'rgba(255, 255, 255, 0.7)',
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
                        I have read and agree to the{' '}
                        <a
                          href="/terms"
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: '#10b981', textDecoration: 'underline' }}
                        >
                          Terms of Service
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

                    <label
                      htmlFor="policies-checkbox-field"
                      style={{
                        display: 'flex',
                        gap: '8px',
                        alignItems: 'flex-start',
                        fontSize: '12px',
                        color: 'rgba(255, 255, 255, 0.7)',
                        cursor: 'pointer',
                        lineHeight: '1.4',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={acceptedPolicies}
                        onChange={(e) => setAcceptedPolicies(e.target.checked)}
                        data-testid="policies-checkbox"
                        id="policies-checkbox-field"
                        style={{ marginTop: '3px', cursor: 'pointer' }}
                      />
                      <span>
                        I have read and acknowledge the{' '}
                        <a
                          href="/refund"
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: '#10b981', textDecoration: 'underline' }}
                        >
                          Refund Policy
                        </a>{' '}
                        and{' '}
                        <a
                          href="/cookies"
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: '#10b981', textDecoration: 'underline' }}
                        >
                          Cookie Policy
                        </a>
                        .
                      </span>
                    </label>
                  </div>

                  <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setRegisterStep(2)}
                      style={{ flex: '1' }}
                    >
                      ← Back
                    </button>
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={loading || !acceptedTerms || !acceptedPolicies}
                      data-testid="submit-button"
                      style={{ flex: '2' }}
                    >
                      {loading ? <span className="spinner"></span> : 'Create account →'}
                    </button>
                  </div>
                </div>
              )}
            </>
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
                  Sign in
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
