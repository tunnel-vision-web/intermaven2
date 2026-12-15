import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, api, setInMemoryToken } from '../App';
import { 
  Home, Users, FileText, HardDrive, Settings, LogOut,
  Palette, Music, Share2, Film, Presentation, Bell,
  TrendingUp, Download, Upload, BarChart3, DollarSign, UserPlus,
  BookOpen, Sparkles, Library, ShoppingBag, Plug, Smartphone, Receipt,
  Activity, Globe, Shield, Eye, EyeOff, Briefcase
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend
} from 'recharts';
import SocialAI from './SocialAI';
import BrandKitAI from './BrandKitAI';
import SmartCrmStudioPanel from './SmartCrmStudioPanel';
import FileManager from './FileManager';
import AIOutputLibrary from './AIOutputLibrary';
import ContractBuilder from './ContractBuilder';
import PressReleaseAI from './PressReleaseAI';
import InvoicePanel from './InvoicePanel';
import MerchBriefAI from './MerchBriefAI';
import GrantFinder from './GrantFinder';
import ContentCalendar from './ContentCalendar';
import Channels from './Channels';
import POSPanel from './POSPanel';
import HostingPanel from './HostingPanel';
import AppMarketplacePanel from './AppMarketplacePanel';
import AdminPanel from './AdminPanel';
import PaymentModal from './PaymentModal';
import BusinessDiscoveryModal from './wizard/BusinessDiscoveryModal';
import WizardShell from './wizard/WizardShell';
import HOW_TO_GUIDES from './wizard/howto-content';
import StrategyPanel from './wizard/StrategyPanel';
import RequiredChannelsCard from './wizard/RequiredChannelsCard';
import FlatIcon from './FlatIcon';
import AppHelpAiControls from './AppHelpAiControls';
import { PERSONAS, INTERMAVEN_PERSONAS, getPersonaMeta, normalizeClientRole, getDefaultTabForRole } from '../data/personasCatalog';

const APPS = {
  brandkit: { id: 'brandkit', name: 'Brand Kit AI', color: '#10b981', icon: Palette, portals: ['business'] },
  social: { id: 'social', name: 'Social AI', color: '#f43f5e', icon: Share2, portals: ['business', 'hospitality'] },
  pos: { id: 'pos', name: 'Intermaven POS', color: '#0ea5e9', icon: Smartphone, portals: ['business'] },
  hosting: { id: 'hosting', name: 'Hosting Manager', color: '#10b981', icon: Globe, portals: ['business'] }
};

const IS_LOCAL_HOST =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

const TUNEMAVENS_DASHBOARD_URL =
  process.env.REACT_APP_TUNEMAVENS_URL ||
  (IS_LOCAL_HOST
    ? `http://${window.location.hostname}:3000/#/dashboard`
    : 'https://tunemavens.com/#/dashboard');

const TUNESTREAM_DASHBOARD_URL =
  process.env.REACT_APP_TUNESTREAM_URL ||
  (IS_LOCAL_HOST
    ? `http://${window.location.hostname}:3001/#/dashboard`
    : 'https://tunestream.co/#/dashboard');

const SYNCMAVENS_DASHBOARD_URL =
  process.env.REACT_APP_SYNCMAVENS_URL ||
  (IS_LOCAL_HOST
    ? `http://${window.location.hostname}:3002/#/dashboard`
    : 'https://syncmavens.com/#/dashboard');

const appendSsoToken = (baseUrl) => {
  try {
    const tok = localStorage.getItem('token');
    if (!tok) return baseUrl;
    const sep = baseUrl.includes('?') ? '&' : '?';
    return `${baseUrl}${sep}token=${encodeURIComponent(tok)}`;
  } catch (_) {
    return baseUrl;
  }
};

const ALL_PORTALS = [
  { id: 'business', label: 'Business', enabled: true },
  { id: 'hospitality', label: 'Hospitality', enabled: false, comingSoon: true },
];

const PLAN_CREDITS = { free: 150, creator: 600, pro: 2500 };

const AVATAR_PRESETS = [
  { id: 'creative', emoji: '🎨', label: 'Creative' },
  { id: 'business', emoji: '💼', label: 'Business' },
  { id: 'producer', emoji: '🎛️', label: 'Producer' },
  { id: 'vocalist', emoji: '🎤', label: 'Vocalist' },
  { id: 'admin', emoji: '🛡️', label: 'Admin' }
];

function Dashboard({ initialPanel = 'overview' }) {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();

  const [activePanel, setActivePanel] = useState(() => {
    const panelParam = new URLSearchParams(window.location.search).get('panel');
    if (panelParam) {
      return panelParam === 'smartcrm' ? 'crm' : panelParam;
    }
    return initialPanel || 'overview';
  });
  const [collapsed, setCollapsed] = useState(false);
  const [openCategories, setOpenCategories] = useState({
    apps: true,
    tools: false,
    admin: false,
  });
  const toggleCategory = (cat) =>
    setOpenCategories((prev) => ({ ...prev, [cat]: !prev[cat] }));
  const [settingsTab, setSettingsTab] = useState('profile');
  const [showProfilePassword, setShowProfilePassword] = useState(false);
  const [billingNotice, setBillingNotice] = useState(null);
  const [billingTransactions, setBillingTransactions] = useState([]);
  const [checkoutPlan, setCheckoutPlan] = useState(null);

  // Notifications & Top-Right Menu State
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifCategory, setNotifCategory] = useState('all');
  const [notifUnreadOnly, setNotifUnreadOnly] = useState(false);
  const [showAdminMenu, setShowAdminMenu] = useState(false);
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [personaDetectText, setPersonaDetectText] = useState('');
  const [personaDetectLoading, setPersonaDetectLoading] = useState(false);
  const [personaSuggestions, setPersonaSuggestions] = useState([]);
  const [personaOnboardBusy, setPersonaOnboardBusy] = useState('');
  const [personaDetectMsg, setPersonaDetectMsg] = useState('');

  // 1. Admin check: ONLY from backend-hydrated session user (never localStorage)
  const isAdminUser = Boolean(
    user?.is_admin === true ||
    ['super_admin', 'admin'].includes((user?.admin_role || '').toLowerCase()) ||
    ['super_admin', 'admin'].includes((user?.role || '').toLowerCase()) ||
    (Array.isArray(user?.roles) &&
      user.roles.some((r) => ['super_admin', 'admin'].includes(String(r).toLowerCase())))
  );
  const isSystemAdmin = isAdminUser;

  // 2. Normalized onboarded roles
  const onboardedRoles = useMemo(() => {
    const raw = Array.isArray(user?.roles) && user.roles.length > 0
      ? user.roles
      : [user?.role || user?.persona || 'founder'];
    return [...new Set(raw.map(normalizeClientRole).filter(Boolean))];
  }, [user?.roles, user?.role, user?.persona]);

  // 3. Visible switcher options
  const visibleSwitchRoles = useMemo(() => {
    if (isAdminUser) return INTERMAVEN_PERSONAS;
    return PERSONAS.filter((r) => r.key !== 'admin' && onboardedRoles.includes(r.key));
  }, [isAdminUser, onboardedRoles]);

  // 4. Only show switcher to Admins or Multi-Role users (2+ roles)
  const canShowRoleSwitcher = isAdminUser || visibleSwitchRoles.length > 1;

  const handleSwitchRole = async (targetRoleRaw) => {
    const targetRole = targetRoleRaw === 'admin' ? 'admin' : normalizeClientRole(targetRoleRaw);
    if (!targetRole) return;
    if (!isAdminUser && (targetRole === 'admin' || !onboardedRoles.includes(targetRole))) {
      return;
    }
    try {
      const res = await api.post('/api/sso/switch-role', { role: targetRole });
      if (!res.data?.ok) return;
      if (res.data.access_token) {
        try {
          localStorage.setItem('token', res.data.access_token);
        } catch (e) {}
        setInMemoryToken(res.data.access_token);
      }
      if (updateUser) {
        updateUser({
          ...user,
          role: res.data.active_role || targetRole,
          persona: targetRole !== 'admin' ? (res.data.active_role || targetRole) : user?.persona,
          roles: res.data.roles || user?.roles,
          is_admin: isAdminUser,
        });
      }
      const nextTab = getDefaultTabForRole(targetRole);
      if (nextTab) setActivePanel(nextTab);
      setShowAdminMenu(false);
      setShowAccountMenu(false);
    } catch (err) {
      console.error('Failed to switch role:', err);
    }
  };

  const handleDetectPostOnboardingPersonas = async () => {
    const queryText = (personaDetectText || user?.bio || user?.brand_name || '').trim();
    if (!queryText) {
      setPersonaDetectMsg('Describe what else you do (e.g., agency, merchant, investor, affiliate).');
      return;
    }
    setPersonaDetectLoading(true);
    setPersonaDetectMsg('');
    try {
      const res = await api.post('/api/ai/detect-personas', {
        text: queryText,
        brand_name: user?.brand_name || '',
        biography: user?.bio || '',
        current_roles: onboardedRoles,
        context: 'post_onboarding',
      });
      const next = res.data?.new_suggestions || [];
      setPersonaSuggestions(next);
      if (next.length === 0) {
        setPersonaDetectMsg('No new personas detected beyond your current roles.');
      }
    } catch (err) {
      setPersonaDetectMsg(err.response?.data?.detail || 'Could not detect personas right now.');
    } finally {
      setPersonaDetectLoading(false);
    }
  };

  const handleOnboardSuggestedRole = async (roleKey) => {
    setPersonaOnboardBusy(roleKey);
    setPersonaDetectMsg('');
    try {
      const res = await api.post('/api/auth/onboard-roles', {
        roles: [roleKey],
        activate_role: roleKey,
      });
      if (res.data?.user && updateUser) {
        updateUser(res.data.user);
      }
      setPersonaSuggestions((prev) => prev.filter((s) => s.role !== roleKey));
      setPersonaDetectMsg(`Added "${roleKey}" to your onboarded personas!`);
    } catch (err) {
      setPersonaDetectMsg(err.response?.data?.detail || 'Failed to onboard role.');
    } finally {
      setPersonaOnboardBusy('');
    }
  };

  const handleMarkOneRead = async (notifId) => {
    try {
      await api.post(`/api/notifications/${notifId}/read`);
      fetchNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  const handleArchiveNotif = async (notifId) => {
    try {
      await api.delete(`/api/notifications/${notifId}`);
      fetchNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  // Analytics / Reports State
  const [analytics, setAnalytics] = useState(null);
  const [userStats, setUserStats] = useState(null);
  const [contactsCount, setContactsCount] = useState(0);
  const [importing, setImporting] = useState(false);
  const [importMsg, setImportMsg] = useState('');

  // Business Discovery State
  const [businessProfile, setBusinessProfile] = useState(null);
  const [showDiscovery, setShowDiscovery] = useState(false);

  // Profile Form State
  const [profileForm, setProfileForm] = useState({
    first_name: '',
    last_name: '',
    phone: '',
    email: '',
    bio: '',
    preferred_channel: 'email',
    avatar: '',
    password: '',
    enabled_portals: ['business', 'music'],
  });

  // Auto-collapse on mobile
  useEffect(() => {
    const handleResize = () => setCollapsed(window.innerWidth < 1024);
    window.addEventListener('resize', handleResize);
    handleResize();
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Verify payment return (?payment=success&ref=... or ?payment=cancelled)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paymentState = params.get('payment');
    const ref = params.get('ref');
    const sessionId = params.get('session_id');
    if (!paymentState) return;

    const cleanUrl = window.location.pathname;
    if (paymentState === 'cancelled') {
      setBillingNotice({ type: 'error', text: 'Checkout was cancelled. No charge was made.' });
      setActivePanel('settings');
      setSettingsTab('billing');
      window.history.replaceState({}, '', cleanUrl);
      return;
    }

    if (paymentState === 'success' && ref) {
      (async () => {
        try {
          const qs = sessionId ? `?session_id=${encodeURIComponent(sessionId)}` : '';
          const verifyRes = await api.get(`/api/payments/verify/${encodeURIComponent(ref)}${qs}`);
          if (verifyRes.data?.status === 'completed') {
            const meRes = await api.get('/api/auth/me');
            updateUser(meRes.data);
            setBillingNotice({
              type: 'success',
              text: `Payment confirmed! Your ${verifyRes.data.plan} pack is active (+${verifyRes.data.credits_added} credits).`,
            });
          } else {
            setBillingNotice({
              type: 'info',
              text: 'Payment is still confirming. Your credits will appear as soon as it settles.',
            });
          }
        } catch (err) {
          setBillingNotice({
            type: 'error',
            text: err.response?.data?.detail || 'Unable to verify payment status.',
          });
        } finally {
          setActivePanel('settings');
          setSettingsTab('billing');
          window.history.replaceState({}, '', cleanUrl);
        }
      })();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (activePanel === 'settings' && settingsTab === 'billing') {
      api.get('/api/payments/transactions')
        .then((res) => setBillingTransactions(res.data?.transactions || []))
        .catch(() => {});
    }
  }, [activePanel, settingsTab]);

  const handleBillingCheckout = (planId) => {
    setBillingNotice(null);
    setCheckoutPlan(
      planId === 'pro'
        ? { id: 'pro', name: 'Pro Bundle', credits: 2500, price_display: 'KES 1,500', price_amount: 1500, currency: 'KES' }
        : { id: 'creator', name: 'Creator Pack', credits: 600, price_display: 'KES 500', price_amount: 500, currency: 'KES' }
    );
  };

  const handlePaymentModalSuccess = async () => {
    try {
      const [meRes, txRes] = await Promise.all([
        api.get('/api/auth/me'),
        api.get('/api/payments/transactions'),
      ]);
      if (meRes.data) updateUser(meRes.data);
      setBillingTransactions(txRes.data?.transactions || []);
      setBillingNotice({ type: 'success', text: 'Payment confirmed! Your credits have been added.' });
    } catch (e) {}
  };

  // Fetch notifications
  const fetchNotifications = async () => {
    try {
      const response = await api.get('/api/notifications');
      setNotifications(response.data.notifications || []);
      setUnreadCount(response.data.unread_count || 0);
    } catch (err) {
      console.error('Error fetching notifications:', err);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  // Fetch dashboard analytics (per-user + admin-overview if admin)
  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const p = await api.get('/api/business-profile');
        setBusinessProfile(p.data);
        // Hydrate enabled_portals from business profile (defaults to business+music)
        if (p.data?.enabled_portals && Array.isArray(p.data.enabled_portals) && p.data.enabled_portals.length > 0) {
          setProfileForm(prev => ({ ...prev, enabled_portals: p.data.enabled_portals }));
        }
        // Show discovery modal automatically if not completed and user hasn't dismissed it
        if (!p.data?.completed && !sessionStorage.getItem('discovery_skipped')) {
          setShowDiscovery(true);
        }
      } catch (e) { /* non-fatal */ }
      try {
        const s = await api.get('/api/user/stats');
        setUserStats(s.data);
      } catch (e) { /* non-fatal */ }
      try {
        const c = await api.get('/api/crm/contacts');
        setContactsCount(Array.isArray(c.data?.contacts) ? c.data.contacts.length : (c.data?.total || 0));
      } catch (e) { /* non-fatal */ }
      if (user.role === 'admin' || user.is_admin) {
        try {
          const a = await api.get('/api/admin/analytics/overview?range=30d');
          setAnalytics(a.data);
        } catch (e) { /* admin-only */ }
      }
    })();
  }, [user]);

  // Build chart series
  const seedDailySeries = (base = 30) => {
    const out = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      out.push({
        day: d.toLocaleDateString('en-US', { weekday: 'short' }),
        runs: Math.max(0, Math.round(base * (0.5 + Math.random()))),
        credits: Math.max(0, Math.round((base / 2) * (0.5 + Math.random())))
      });
    }
    return out;
  };
  const APP_COLORS = ['#10b981', '#22d3ee', '#f43f5e', '#f59e0b', '#8b5cf6'];

  // CSV export of user's CRM contacts
  const handleExportContacts = async () => {
    try {
      const res = await api.get('/api/crm/contacts');
      const contacts = res.data?.contacts || [];
      if (!contacts.length) { alert('No contacts to export.'); return; }
      const headers = ['first_name', 'last_name', 'email', 'phone', 'tags'];
      const rows = contacts.map(c => headers.map(h => {
        const v = c[h];
        if (Array.isArray(v)) return `"${v.join('|')}"`;
        return `"${(v ?? '').toString().replace(/"/g, '""')}"`;
      }).join(','));
      const csv = [headers.join(','), ...rows].join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `intermaven-contacts-${Date.now()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert('Export failed: ' + (err.response?.data?.detail || err.message));
    }
  };

  const handleImportContacts = async (file) => {
    if (!file) return;
    setImporting(true); setImportMsg('');
    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).filter(Boolean);
      if (lines.length < 2) { setImportMsg('Empty or invalid CSV.'); setImporting(false); return; }
      const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/"/g, ''));
      const contacts = lines.slice(1).map(line => {
        const cells = line.match(/("[^"]*"|[^,]+)/g) || [];
        const obj = {};
        headers.forEach((h, i) => { obj[h] = (cells[i] || '').replace(/^"|"$/g, ''); });
        if (obj.tags) obj.tags = obj.tags.split('|').filter(Boolean);
        return obj;
      }).filter(c => c.email);
      const res = await api.post('/api/crm/contacts/import', { contacts });
      setImportMsg(`Imported ${res.data?.imported ?? contacts.length} contact(s).`);
      const c = await api.get('/api/crm/contacts');
      setContactsCount(Array.isArray(c.data?.contacts) ? c.data.contacts.length : (c.data?.total || 0));
    } catch (err) {
      setImportMsg('Import failed: ' + (err.response?.data?.detail || err.message));
    } finally {
      setImporting(false);
    }
  };

  useEffect(() => {
    if (user) {
      setProfileForm({
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        phone: user.phone || '',
        email: user.email || '',
        bio: user.bio || '',
        preferred_channel: user.preferred_channel || 'email',
        avatar: user.avatar || '',
        password: ''
      });
    }
  }, [user]);

  const handleLogoClick = () => navigate('/');
  const toggleCollapse = () => setCollapsed(!collapsed);

  const openApp = (appId) => {
    console.log('%c🚀 APP CARD CLICKED → Loading: ' + appId, 'background:#22d3ee;color:#0f172a;font-weight:bold;padding:4px 8px;border-radius:4px');
    setActivePanel(appId);
  };

  const handleBellClick = async () => {
    setShowNotifications(!showNotifications);
    if (!showNotifications && unreadCount > 0) {
      try {
        await api.post('/api/notifications/mark-read');
        setUnreadCount(0);
      } catch (err) {
        console.error('Error marking notifications as read:', err);
      }
    }
  };

  const handleSaveProfile = async () => {
    try {
      const { enabled_portals, ...rest } = profileForm;
      const payload = { ...rest };
      if (!payload.password) delete payload.password;
      
      const response = await api.put('/api/user/profile', payload);
      updateUser(response.data);
      // Save portal preference separately to business profile
      try {
        await api.put('/api/business-profile', { enabled_portals: enabled_portals || ['business', 'music'] });
      } catch (e) { /* non-fatal */ }
      alert('Profile updated successfully!');
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to update profile');
    }
  };

  // Filter APPS based on the user's enabled portals (default business + music)
  const enabledPortals = profileForm.enabled_portals && profileForm.enabled_portals.length > 0
    ? profileForm.enabled_portals
    : ['business', 'music'];
  const visibleApps = Object.values(APPS).filter(app =>
    !app.portals || app.portals.some(p => enabledPortals.includes(p))
  );

  const sidebarWidth = collapsed ? '70px' : '20%';
  const currentPlan = user?.plan || 'free';

  // Onboarding items definition
  const onboardingSteps = [
    {
      id: 'profile',
      label: 'Complete your profile details (First & Last Name, Phone, Bio)',
      isCompleted: !!(user?.first_name && user?.phone && user?.bio),
      action: () => { setActivePanel('settings'); setSettingsTab('profile'); }
    },
    {
      id: 'avatar',
      label: 'Select a customized profile avatar',
      isCompleted: !!user?.avatar,
      action: () => { setActivePanel('settings'); setSettingsTab('profile'); }
    },
    {
      id: 'channel',
      label: 'Set your preferred CRM communication channel',
      isCompleted: !!user?.preferred_channel,
      action: () => { setActivePanel('settings'); setSettingsTab('profile'); }
    },
    {
      id: 'brandkit',
      label: 'Add your AI Brand Name setting',
      isCompleted: !!user?.brand_name,
      action: () => { setActivePanel('brandkit'); }
    }
  ];

  const completedStepsCount = onboardingSteps.filter(s => s.isCompleted).length;
  const onboardingProgress = Math.round((completedStepsCount / onboardingSteps.length) * 100);

  // Derived chart data (depends on onboarding + analytics state defined above)
  const activitySeries = userStats?.daily_activity?.length
    ? userStats.daily_activity
    : seedDailySeries(userStats?.ai_runs_week ? Math.max(2, userStats.ai_runs_week) : 4);

  const appUsageData = (() => {
    if (analytics?.top_tools?.length) {
      return analytics.top_tools.map(t => ({ name: APPS[t.tool_id]?.name || t.tool_id, value: t.count }));
    }
    return Object.values(APPS).slice(0, 5).map(a => ({ name: a.name, value: Math.floor(Math.random() * 10) + 1 }));
  })();

  const onboardingPieData = [
    { name: 'Completed', value: completedStepsCount },
    { name: 'Remaining', value: Math.max(0, onboardingSteps.length - completedStepsCount) }
  ];

  const renderAvatar = (u, size = 36) => {
    const preset = AVATAR_PRESETS.find(p => p.id === u?.avatar);
    if (preset) {
      return (
        <div style={{ width: `${size}px`, height: `${size}px`, borderRadius: '3px', backgroundColor: '#334155', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: `${size * 0.5}px` }}>
          {preset.emoji}
        </div>
      );
    }
    if (u?.avatar && (u.avatar.startsWith('http') || u.avatar.startsWith('/'))) {
      return (
        <img src={u.avatar} alt="Avatar" style={{ width: `${size}px`, height: `${size}px`, borderRadius: '3px', objectFit: 'cover' }} />
      );
    }
    return (
      <div style={{ width: `${size}px`, height: `${size}px`, borderRadius: '3px', backgroundColor: '#22d3ee', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0f172a', fontWeight: 'bold', fontSize: `${size * 0.4}px` }}>
        {(u?.first_name?.[0] || u?.email?.[0] || 'U').toUpperCase()}
      </div>
    );
  };

  const getAccountTypeLabel = () => {
    if (user?.admin_role) {
      return `Admin (${user.admin_role.toUpperCase()})`;
    }
    switch (currentPlan) {
      case 'pro': return 'Pro Plan';
      case 'creator': return 'Creator Plan';
      default: return 'Free Starter';
    }
  };

  const getBadgeColor = () => {
    if (user?.admin_role) return '#ef4444';
    if (currentPlan === 'pro') return '#8b5cf6';
    if (currentPlan === 'creator') return '#22d3ee';
    return '#64748b';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', width: '100%', maxWidth: '100vw', overflow: 'hidden', backgroundColor: '#0f172a' }} className="backend-container">
      
      {/* TOP LOGO BAR */}
      <div style={{ 
        width: '100%', 
        minHeight: '68px', 
        flexShrink: 0,
        backgroundColor: '#1e2937', 
        borderBottom: '1px solid #334155', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'space-between',
        flexWrap: 'nowrap',
        gap: '12px',
        padding: '10px 16px 10px 0',
        boxSizing: 'border-box',
        position: 'relative',
        zIndex: 50
      }}>
        {/* Centered logo container horizontally matching the sidebar width */}
        <div style={{ 
          width: sidebarWidth, 
          flexShrink: 0,
          display: 'flex', 
          flexDirection: 'column',
          justifyContent: 'center', 
          alignItems: 'center',
          transition: 'all 0.3s ease',
        }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
            <img 
              src="/images/logos/intermaven/intermaven-logo-web.png" 
              alt="Intermaven" 
              style={{ 
                height: '38px', 
                cursor: 'pointer', 
                maxWidth: collapsed ? '45px' : '180px', 
                transition: 'all 0.3s ease',
                objectFit: 'contain'
              }} 
              onClick={handleLogoClick} 
            />
            {!collapsed && (
              <span style={{ fontSize: '9px', fontWeight: 800, letterSpacing: '1.2px', textTransform: 'uppercase', color: '#00f0ff', marginTop: '-3px' }}>beta</span>
            )}
          </div>
        </div>

        {/* Top-Right Header Elements */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', flex: '1 1 auto', minWidth: 0, gap: '8px 10px', flexWrap: 'wrap' }}>

          {/* Platform Switcher (Intermaven <-> TuneMavens / TuneStream / SyncMavens) */}
          <div
            data-testid="dashboard-platform-switcher"
            role="navigation"
            aria-label="Platform Switcher"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              height: '32px',
              boxSizing: 'border-box',
              background: 'rgba(15, 23, 42, 0.7)',
              border: '1px solid #334155',
              borderRadius: '8px',
              padding: '2px',
              gap: '2px',
              flexShrink: 0,
            }}
          >
            <span
              aria-current="page"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                height: '26px',
                padding: '0 9px',
                borderRadius: '6px',
                background: 'rgba(34, 211, 238, 0.16)',
                border: '1px solid rgba(34, 211, 238, 0.35)',
                color: '#22d3ee',
                fontSize: '11.5px',
                fontWeight: 700,
                whiteSpace: 'nowrap',
              }}
            >
              <Briefcase size={12} />
              <span>Intermaven</span>
            </span>
            {[
              { id: 'tunemavens', label: 'TuneMavens', href: appendSsoToken(TUNEMAVENS_DASHBOARD_URL), hoverBg: 'rgba(192, 132, 252, 0.14)', hoverColor: '#e9d5ff', icon: Music },
              { id: 'tunestream', label: 'TuneStream', href: appendSsoToken(TUNESTREAM_DASHBOARD_URL), hoverBg: 'rgba(34, 211, 238, 0.14)', hoverColor: '#67e8f9', icon: null },
              { id: 'syncmavens', label: 'SyncMavens', href: appendSsoToken(SYNCMAVENS_DASHBOARD_URL), hoverBg: 'rgba(16, 185, 129, 0.14)', hoverColor: '#6ee7b7', icon: null },
            ].map((plat) => (
              <a
                key={plat.id}
                href={plat.href}
                data-testid={`platform-switch-${plat.id}`}
                title={`Switch to ${plat.label} Dashboard`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  height: '26px',
                  padding: '0 8px',
                  borderRadius: '6px',
                  color: '#cbd5e1',
                  fontSize: '11.5px',
                  fontWeight: 600,
                  textDecoration: 'none',
                  whiteSpace: 'nowrap',
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = plat.hoverBg;
                  e.currentTarget.style.color = plat.hoverColor;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'transparent';
                  e.currentTarget.style.color = '#cbd5e1';
                }}
              >
                {plat.icon && <plat.icon size={12} />}
                <span>{plat.label}</span>
              </a>
            ))}
          </div>
          
          {/* Role / Persona Switcher (Only for Admins or Multi-Role users with 2+ onboarded roles) */}
          {canShowRoleSwitcher && (
            <div style={{ display: 'inline-flex', alignItems: 'center', height: '32px', boxSizing: 'border-box', gap: '6px', background: 'rgba(255,255,255,0.04)', border: '1px solid #334155', borderRadius: '8px', padding: '0 8px', flexShrink: 0 }}>
              <FlatIcon name={getPersonaMeta(user?.role || user?.persona).icon} size={18} color={getPersonaMeta(user?.role || user?.persona).accent} />
              <select
                value={user?.role || user?.persona || 'founder'}
                onChange={(e) => handleSwitchRole(e.target.value)}
                aria-label="Active Persona"
                data-testid="dashboard-persona-select"
                style={{ background: 'transparent', border: 'none', color: '#e2e8f0', fontSize: '11.5px', fontWeight: 600, cursor: 'pointer', outline: 'none', height: '28px' }}
              >
                {isAdminUser && (
                  <option value="admin" style={{ background: '#0f172a' }}>System Admin</option>
                )}
                {visibleSwitchRoles.filter((p) => p.side === 'creative').length > 0 && (
                  <optgroup label="Creative & Media" style={{ background: '#0f172a' }}>
                    {visibleSwitchRoles.filter((p) => p.side === 'creative').map((p) => (
                      <option key={p.key} value={p.key} style={{ background: '#0f172a' }}>{p.shortLabel}</option>
                    ))}
                  </optgroup>
                )}
                {visibleSwitchRoles.filter((p) => p.side === 'business').length > 0 && (
                  <optgroup label="Business & Enterprise" style={{ background: '#0f172a' }}>
                    {visibleSwitchRoles.filter((p) => p.side === 'business').map((p) => (
                      <option key={p.key} value={p.key} style={{ background: '#0f172a' }}>{p.shortLabel}</option>
                    ))}
                  </optgroup>
                )}
              </select>
            </div>
          )}

          {/* Get Help & Ask AI */}
          <AppHelpAiControls appId={activePanel} persona={user?.persona || 'founder'} compact />

          {/* Account Type Badge */}
          <div style={{ 
            display: 'inline-flex',
            alignItems: 'center',
            height: '32px',
            boxSizing: 'border-box',
            backgroundColor: getBadgeColor(), 
            color: '#ffffff', 
            padding: '0 10px', 
            borderRadius: '6px', 
            fontSize: '11px', 
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}>
            {getAccountTypeLabel()}
          </div>

          {/* View Site link */}
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            data-testid="view-site-link"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              height: '32px',
              boxSizing: 'border-box',
              color: '#cbd5e1',
              fontSize: '11.5px',
              fontWeight: 600,
              textDecoration: 'none',
              padding: '0 10px',
              border: '1px solid #334155',
              borderRadius: '8px',
              whiteSpace: 'nowrap',
              flexShrink: 0,
              transition: 'all 0.2s'
            }}
          >
            View Site ↗
          </a>

          {/* Expanded Notification Area (TuneMavens Protocol) */}
          <div style={{ position: 'relative' }}>
            <button 
              onClick={() => setShowNotifications((s) => !s)}
              data-testid="notifications-bell-btn"
              title="Notifications & Inbox"
              style={{ 
                background: showNotifications ? 'rgba(34,211,238,0.14)' : 'rgba(255,255,255,0.04)', 
                border: '1px solid #334155', 
                color: '#cbd5e1', 
                cursor: 'pointer', 
                display: 'flex', 
                alignItems: 'center', 
                position: 'relative', 
                padding: '7px 9px',
                borderRadius: '8px'
              }}
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span style={{ 
                  position: 'absolute', 
                  top: '-4px', 
                  right: '-4px', 
                  backgroundColor: '#ef4444', 
                  color: 'white', 
                  borderRadius: '50%', 
                  minWidth: '17px', 
                  height: '17px', 
                  fontSize: '10px', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center', 
                  fontWeight: 'bold',
                  padding: '0 4px'
                }}>
                  {unreadCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <div style={{ 
                position: 'absolute', 
                top: '44px', 
                right: '0', 
                width: '400px', 
                maxWidth: '92vw',
                backgroundColor: '#0f172a', 
                border: '1px solid #334155', 
                borderRadius: '12px', 
                boxShadow: '0 20px 35px rgba(0, 0, 0, 0.65)', 
                zIndex: 120, 
                padding: '14px' 
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #1e293b', paddingBottom: '10px', marginBottom: '10px' }}>
                  <div>
                    <h5 style={{ margin: 0, color: '#f1f5f9', fontSize: '14px', fontWeight: 700 }}>Notifications & Inbox</h5>
                    <span style={{ fontSize: '11px', color: '#94a3b8' }}>{unreadCount} unread</span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <button
                      type="button"
                      onClick={() => setNotifUnreadOnly((u) => !u)}
                      style={{ fontSize: '11px', padding: '4px 8px', borderRadius: '6px', border: '1px solid #334155', background: notifUnreadOnly ? 'rgba(34,211,238,0.16)' : 'transparent', color: notifUnreadOnly ? '#22d3ee' : '#94a3b8', cursor: 'pointer' }}
                    >
                      Unread only
                    </button>
                    <button
                      type="button"
                      onClick={async () => { await api.post('/api/notifications/mark-read'); fetchNotifications(); }}
                      style={{ fontSize: '11px', padding: '4px 8px', borderRadius: '6px', border: 'none', background: 'rgba(16,185,129,0.16)', color: '#34d399', fontWeight: 600, cursor: 'pointer' }}
                    >
                      Mark all read
                    </button>
                  </div>
                </div>

                {/* Category Tabs */}
                <div style={{ display: 'flex', gap: '6px', marginBottom: '10px', flexWrap: 'wrap' }}>
                  {['all', 'system', 'crm', 'support'].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setNotifCategory(cat)}
                      style={{
                        fontSize: '11px',
                        padding: '4px 9px',
                        borderRadius: '999px',
                        border: notifCategory === cat ? '1px solid #22d3ee' : '1px solid #334155',
                        background: notifCategory === cat ? 'rgba(34,211,238,0.16)' : 'transparent',
                        color: notifCategory === cat ? '#67e8f9' : '#94a3b8',
                        textTransform: 'capitalize',
                        cursor: 'pointer',
                      }}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div style={{ maxHeight: '300px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {(() => {
                    const filtered = notifications.filter((n) => {
                      if (notifUnreadOnly && n.read) return false;
                      if (notifCategory !== 'all' && (n.category || 'system') !== notifCategory) return false;
                      return true;
                    });
                    if (filtered.length === 0) {
                      return <div style={{ padding: '20px 0', textAlign: 'center', color: '#64748b', fontSize: '13px' }}>No notifications in this view</div>;
                    }
                    return filtered.map((n, i) => (
                      <div key={n.id || i} style={{ display: 'flex', gap: '10px', padding: '10px', borderRadius: '8px', background: n.read ? 'rgba(255,255,255,0.02)' : 'rgba(34,211,238,0.07)', border: n.read ? '1px solid rgba(255,255,255,0.05)' : '1px solid rgba(34,211,238,0.22)' }}>
                        <FlatIcon name={n.category === 'crm' ? 'crm' : n.category === 'support' ? 'help' : 'maven'} size={26} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '6px' }}>
                            <div style={{ fontSize: '12px', fontWeight: 700, color: '#e2e8f0' }}>{n.title}</div>
                            <div style={{ display: 'flex', gap: '4px' }}>
                              {!n.read && n.id && (
                                <button type="button" onClick={() => handleMarkOneRead(n.id)} title="Mark read" style={{ background: 'none', border: 'none', color: '#22d3ee', fontSize: '11px', cursor: 'pointer' }}>✓</button>
                              )}
                              {n.id && (
                                <button type="button" onClick={() => handleArchiveNotif(n.id)} title="Archive" style={{ background: 'none', border: 'none', color: '#64748b', fontSize: '12px', cursor: 'pointer' }}>×</button>
                              )}
                            </div>
                          </div>
                          <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px', lineHeight: '1.4' }}>{n.message || n.text}</div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
                            <span style={{ fontSize: '10px', color: '#64748b' }}>
                              {n.created_at ? new Date(n.created_at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}
                            </span>
                            {n.action_url && (
                              <button type="button" onClick={() => { setShowNotifications(false); navigate(n.action_url); }} style={{ fontSize: '11px', color: '#22d3ee', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>
                                {n.action_label || 'Open →'}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ));
                  })()}
                </div>
              </div>
            )}
          </div>

          {/* Top-Right Admin Functions (System Admin only) */}
          {isSystemAdmin && (
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                onClick={() => setShowAdminMenu((s) => !s)}
                data-testid="top-admin-menu-btn"
                title="Admin Functions"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 10px',
                  borderRadius: '8px',
                  border: '1px solid rgba(239,68,68,0.4)',
                  background: 'rgba(239,68,68,0.12)',
                  color: '#fca5a5',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <FlatIcon name="admin" size={18} />
                <span>Admin</span>
              </button>
              {showAdminMenu && (
                <div style={{ position: 'absolute', top: '42px', right: 0, width: '220px', background: '#0f172a', border: '1px solid #334155', borderRadius: '10px', padding: '6px', zIndex: 120, boxShadow: '0 14px 28px rgba(0,0,0,0.6)' }}>
                  <button type="button" onClick={() => { setActivePanel('admin'); setShowAdminMenu(false); }} style={{ width: '100%', textAlign: 'left', padding: '9px 12px', background: 'transparent', border: 'none', color: '#e2e8f0', fontSize: '12px', fontWeight: 600, cursor: 'pointer', borderRadius: '6px' }}>
                    Admin Console & Users
                  </button>
                  <button type="button" onClick={() => { setActivePanel('cms'); setShowAdminMenu(false); }} style={{ width: '100%', textAlign: 'left', padding: '9px 12px', background: 'transparent', border: 'none', color: '#34d399', fontSize: '12px', fontWeight: 600, cursor: 'pointer', borderRadius: '6px' }}>
                    Mother-CMS Studio
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Non-Admin Account & Add Another Persona (AI) Dropdown */}
          {!isAdminUser && (
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                onClick={() => {
                  if (!personaDetectText && (user?.bio || user?.brand_name)) {
                    setPersonaDetectText(user.bio || user.brand_name);
                  }
                  setShowAccountMenu((v) => !v);
                }}
                data-testid="account-persona-menu-btn"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 10px',
                  borderRadius: '8px',
                  border: '1px solid #334155',
                  background: showAccountMenu ? 'rgba(34,211,238,0.16)' : 'rgba(255,255,255,0.04)',
                  color: '#e2e8f0',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <Sparkles size={14} color="#22d3ee" />
                <span>Add Persona</span>
              </button>
              {showAccountMenu && (
                <div
                  data-testid="account-persona-dropdown"
                  style={{
                    position: 'absolute',
                    top: '42px',
                    right: 0,
                    width: '320px',
                    maxWidth: '90vw',
                    background: '#0f172a',
                    border: '1px solid #334155',
                    borderRadius: '12px',
                    padding: '14px',
                    zIndex: 130,
                    boxShadow: '0 20px 35px rgba(0,0,0,0.65)',
                  }}
                >
                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#f1f5f9', marginBottom: '4px' }}>
                    Add Another Persona (AI)
                  </div>
                  <div style={{ fontSize: '11px', color: '#94a3b8', marginBottom: '8px' }}>
                    Active roles: {onboardedRoles.join(', ')}
                  </div>
                  <textarea
                    rows={2}
                    value={personaDetectText}
                    onChange={(e) => setPersonaDetectText(e.target.value)}
                    placeholder="Describe what else you do (e.g., I run an agency and also promote affiliate links)..."
                    style={{
                      width: '100%',
                      background: '#1e293b',
                      border: '1px solid #334155',
                      borderRadius: '8px',
                      padding: '8px',
                      color: '#f1f5f9',
                      fontSize: '12px',
                      resize: 'vertical',
                      marginBottom: '8px',
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleDetectPostOnboardingPersonas}
                    disabled={personaDetectLoading}
                    style={{
                      width: '100%',
                      padding: '7px 10px',
                      borderRadius: '8px',
                      border: 'none',
                      background: 'linear-gradient(135deg, #06b6d4, #3b82f6)',
                      color: '#fff',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: personaDetectLoading ? 'wait' : 'pointer',
                    }}
                  >
                    {personaDetectLoading ? 'Detecting...' : 'Detect Personas with AI'}
                  </button>
                  {personaDetectMsg && (
                    <div style={{ fontSize: '11px', color: '#38bdf8', marginTop: '8px' }}>{personaDetectMsg}</div>
                  )}
                  {personaSuggestions.length > 0 && (
                    <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {personaSuggestions.map((s) => (
                        <div
                          key={s.role}
                          style={{
                            padding: '8px',
                            borderRadius: '8px',
                            background: 'rgba(255,255,255,0.04)',
                            border: '1px solid #334155',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '8px',
                          }}
                        >
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: '12px', fontWeight: 700, color: '#f1f5f9' }}>
                              {getPersonaMeta(s.role).shortLabel} ({Math.round((s.confidence || 0.8) * 100)}%)
                            </div>
                            <div style={{ fontSize: '11px', color: '#94a3b8' }}>{s.reason}</div>
                          </div>
                          <button
                            type="button"
                            disabled={personaOnboardBusy === s.role}
                            onClick={() => handleOnboardSuggestedRole(s.role)}
                            style={{
                              flexShrink: 0,
                              padding: '5px 9px',
                              borderRadius: '6px',
                              border: 'none',
                              background: '#10b981',
                              color: '#fff',
                              fontSize: '11px',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            {personaOnboardBusy === s.role ? '...' : '+ Onboard'}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Top-Right Settings Button */}
          <button
            type="button"
            onClick={() => { setActivePanel('settings'); setSettingsTab('profile'); }}
            data-testid="top-settings-btn"
            title="Account & Persona Settings"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 10px',
              borderRadius: '8px',
              border: '1px solid #334155',
              background: activePanel === 'settings' ? 'rgba(34,211,238,0.16)' : 'rgba(255,255,255,0.04)',
              color: '#e2e8f0',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <FlatIcon name="settings" size={18} />
            <span>Settings</span>
          </button>

        </div>
      </div>

      <div style={{ display: 'flex', flex: 1, minHeight: 0, minWidth: 0, maxWidth: '100%', overflow: 'hidden' }}>

        {/* SIDEBAR */}
        <div style={{ 
          width: sidebarWidth, 
          minWidth: collapsed ? '70px' : '20%', 
          maxWidth: collapsed ? '70px' : '20%', 
          height: '100%',
          overflow: 'hidden',
          backgroundColor: '#1e2937', 
          display: 'flex', 
          flexDirection: 'column', 
          transition: 'all 0.3s ease',
          borderRight: '1px solid #334155'
        }}>

          <div style={{ padding: '20px 16px', flexShrink: 0, borderBottom: '1px solid #334155', display: 'flex', alignItems: 'center', justifyContent: collapsed ? 'center' : 'space-between', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              {renderAvatar(user, 36)}
              {!collapsed && (
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {user?.first_name ? `${user.first_name} ${user.last_name || ''}` : 'User'}
                  </div>
                  <div style={{ fontSize: '12px', color: '#64748b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {user?.email}
                  </div>
                </div>
              )}
            </div>
            <button onClick={toggleCollapse} style={{ background: 'none', border: 'none', color: '#64748b', fontSize: '22px', cursor: 'pointer' }}>
              {collapsed ? '›' : '‹'}
            </button>
          </div>

          <div className="dashboard-sidebar-nav" style={{ flex: 1, minHeight: 0, padding: '12px 0', overflowY: 'auto', fontSize: '12px' }}>

            <button onClick={() => setActivePanel('overview')} style={{ width: '100%', padding: collapsed ? '12px' : '10px 24px', display: 'flex', alignItems: 'center', gap: '12px', background: activePanel === 'overview' ? '#334155' : 'transparent', border: 'none', color: '#e2e8f0', textAlign: 'left', cursor: 'pointer', fontSize: '12px' }}>
              <Home size={18} color="#22d3ee" />
              {!collapsed && <span>Dashboard</span>}
            </button>

            <button onClick={() => setActivePanel('marketplace')} style={{ width: '100%', padding: collapsed ? '12px' : '10px 24px', display: 'flex', alignItems: 'center', gap: '12px', background: activePanel === 'marketplace' ? '#334155' : 'transparent', border: 'none', color: '#22d3ee', fontWeight: 600, textAlign: 'left', cursor: 'pointer', fontSize: '12px' }}>
              <Globe size={18} color="#22d3ee" />
              {!collapsed && <span>App Marketplace</span>}
            </button>

            <button
              type="button"
              className="sidebar-cat-toggle"
              onClick={() => toggleCategory('apps')}
              style={{ width: '100%', padding: collapsed ? '10px 16px' : '10px 24px 6px', display: 'flex', alignItems: 'center', justifyContent: collapsed ? 'center' : 'space-between', background: 'transparent', border: 'none', fontSize: '10px', color: '#94a3b8', fontWeight: 700, letterSpacing: '0.06em', cursor: 'pointer', marginTop: '6px' }}
            >
              {!collapsed && <span>MY APPS</span>}
              <span style={{ fontSize: '10px', opacity: 0.85 }}>{openCategories.apps ? '▾' : '▸'}</span>
            </button>

            {openCategories.apps && visibleApps.map(app => (
              <button
                key={app.id}
                onClick={() => openApp(app.id)}
                style={{ width: '100%', padding: collapsed ? '12px' : '10px 24px', display: 'flex', alignItems: 'center', gap: '12px', background: activePanel === app.id ? '#334155' : 'transparent', border: 'none', color: '#e2e8f0', textAlign: 'left', cursor: 'pointer', fontSize: '12px' }}
              >
                <FlatIcon name={app.id} size={20} />
                {!collapsed && <span>{app.name}</span>}
              </button>
            ))}

            <button
              type="button"
              className="sidebar-cat-toggle"
              onClick={() => toggleCategory('tools')}
              style={{ width: '100%', padding: collapsed ? '10px 16px' : '10px 24px 6px', display: 'flex', alignItems: 'center', justifyContent: collapsed ? 'center' : 'space-between', background: 'transparent', border: 'none', fontSize: '10px', color: '#94a3b8', fontWeight: 700, letterSpacing: '0.06em', cursor: 'pointer', marginTop: '10px' }}
            >
              {!collapsed && <span>TOOLS</span>}
              <span style={{ fontSize: '10px', opacity: 0.85 }}>{openCategories.tools ? '▾' : '▸'}</span>
            </button>

            {openCategories.tools && (
              <>
            <button onClick={() => setActivePanel('filemanager')} style={{ width: '100%', padding: collapsed ? '12px' : '10px 24px', display: 'flex', alignItems: 'center', gap: '12px', background: activePanel === 'filemanager' ? '#334155' : 'transparent', border: 'none', color: '#e2e8f0', textAlign: 'left', cursor: 'pointer', fontSize: '12px' }}>
              <HardDrive size={18} color="#22d3ee" />
              {!collapsed && <span>File Manager</span>}
            </button>

            <button onClick={() => setActivePanel('outputs')} style={{ width: '100%', padding: collapsed ? '12px' : '10px 24px', display: 'flex', alignItems: 'center', gap: '12px', background: activePanel === 'outputs' ? '#334155' : 'transparent', border: 'none', color: '#e2e8f0', textAlign: 'left', cursor: 'pointer', fontSize: '12px' }}>
              <Sparkles size={18} color="#10b981" />
              {!collapsed && <span>AI Output Library</span>}
            </button>

            <button onClick={() => setActivePanel('contracts')} style={{ width: '100%', padding: collapsed ? '12px' : '10px 24px', display: 'flex', alignItems: 'center', gap: '12px', background: activePanel === 'contracts' ? '#334155' : 'transparent', border: 'none', color: '#e2e8f0', textAlign: 'left', cursor: 'pointer', fontSize: '12px' }}>
              <Shield size={18} color="#a78bfa" />
              {!collapsed && <span>Contract Builder</span>}
            </button>

            <button onClick={() => setActivePanel('pressrelease')} style={{ width: '100%', padding: collapsed ? '12px' : '10px 24px', display: 'flex', alignItems: 'center', gap: '12px', background: activePanel === 'pressrelease' ? '#334155' : 'transparent', border: 'none', color: '#e2e8f0', textAlign: 'left', cursor: 'pointer', fontSize: '12px' }}>
              <BookOpen size={18} color="#38bdf8" />
              {!collapsed && <span>Press Release AI</span>}
            </button>

            <button onClick={() => setActivePanel('invoices')} style={{ width: '100%', padding: collapsed ? '12px' : '10px 24px', display: 'flex', alignItems: 'center', gap: '12px', background: activePanel === 'invoices' ? '#334155' : 'transparent', border: 'none', color: '#e2e8f0', textAlign: 'left', cursor: 'pointer', fontSize: '12px' }}>
              <Receipt size={18} color="#10b981" />
              {!collapsed && <span>Invoices & Payments</span>}
            </button>

            <button onClick={() => setActivePanel('merchbrief')} style={{ width: '100%', padding: collapsed ? '12px' : '10px 24px', display: 'flex', alignItems: 'center', gap: '12px', background: activePanel === 'merchbrief' ? '#334155' : 'transparent', border: 'none', color: '#e2e8f0', textAlign: 'left', cursor: 'pointer', fontSize: '12px' }}>
              <ShoppingBag size={18} color="#10b981" />
              {!collapsed && <span>Merch Designer Brief</span>}
            </button>

            <button onClick={() => setActivePanel('grants')} style={{ width: '100%', padding: collapsed ? '12px' : '10px 24px', display: 'flex', alignItems: 'center', gap: '12px', background: activePanel === 'grants' ? '#334155' : 'transparent', border: 'none', color: '#e2e8f0', textAlign: 'left', cursor: 'pointer', fontSize: '12px' }}>
              <Library size={18} color="#34d399" />
              {!collapsed && <span>Grant Finder</span>}
            </button>

            <button onClick={() => setActivePanel('calendar')} style={{ width: '100%', padding: collapsed ? '12px' : '10px 24px', display: 'flex', alignItems: 'center', gap: '12px', background: activePanel === 'calendar' ? '#334155' : 'transparent', border: 'none', color: '#e2e8f0', textAlign: 'left', cursor: 'pointer', fontSize: '12px' }}>
              <Share2 size={18} color="#f43f5e" />
              {!collapsed && <span>Content Calendar</span>}
            </button>

            <button onClick={() => setActivePanel('crm')} style={{ width: '100%', padding: collapsed ? '12px' : '10px 24px', display: 'flex', alignItems: 'center', gap: '12px', background: activePanel === 'crm' ? '#334155' : 'transparent', border: 'none', color: '#e2e8f0', textAlign: 'left', cursor: 'pointer', fontSize: '12px' }}>
              <Users size={18} color="#22d3ee" />
              {!collapsed && <span>Smart CRM</span>}
            </button>

            <button onClick={() => setActivePanel('channels')} data-testid="sidebar-channels-btn" style={{ width: '100%', padding: collapsed ? '12px' : '10px 24px', display: 'flex', alignItems: 'center', gap: '12px', background: activePanel === 'channels' ? '#334155' : 'transparent', border: 'none', color: '#e2e8f0', textAlign: 'left', cursor: 'pointer', fontSize: '12px' }}>
              <Plug size={18} color="#22d3ee" />
              {!collapsed && <span>Channels</span>}
            </button>
              </>
            )}
          </div>

          {/* PINNED BOTTOM DOCK: ADMIN & CMS + SETTINGS + LOG OUT (always visible) */}
          <div className="dashboard-sidebar-nav" style={{ flexShrink: 0, borderTop: '1px solid #334155', padding: '6px 0 10px', backgroundColor: '#1e2937', fontSize: '12px' }}>
            {isSystemAdmin && (
              <>
                <button
                  type="button"
                  className="sidebar-cat-toggle"
                  onClick={() => toggleCategory('admin')}
                  style={{ width: '100%', padding: collapsed ? '8px 16px' : '6px 24px', display: 'flex', alignItems: 'center', justifyContent: collapsed ? 'center' : 'space-between', background: 'transparent', border: 'none', fontSize: '10px', color: '#10b981', fontWeight: 700, letterSpacing: '0.06em', cursor: 'pointer' }}
                >
                  {!collapsed && <span>ADMIN & CMS</span>}
                  <span style={{ fontSize: '10px', opacity: 0.85 }}>{openCategories.admin ? '▾' : '▸'}</span>
                </button>

                {openCategories.admin && (
                  <>
                    <button
                      onClick={() => setActivePanel('cms')}
                      data-testid="sidebar-cms-btn"
                      style={{ width: '100%', padding: collapsed ? '10px 12px' : '8px 24px', display: 'flex', alignItems: 'center', gap: '12px', background: activePanel === 'cms' ? '#334155' : 'transparent', border: 'none', color: '#10b981', textAlign: 'left', cursor: 'pointer', fontWeight: 600, fontSize: '12px' }}
                    >
                      <Globe size={18} color="#10b981" />
                      {!collapsed && <span>Mother-CMS</span>}
                    </button>

                    <button
                      onClick={() => setActivePanel('seo')}
                      data-testid="sidebar-seo-btn"
                      style={{ width: '100%', padding: collapsed ? '10px 12px' : '8px 24px', display: 'flex', alignItems: 'center', gap: '12px', background: activePanel === 'seo' ? '#334155' : 'transparent', border: 'none', color: '#22d3ee', textAlign: 'left', cursor: 'pointer', fontWeight: 600, fontSize: '12px' }}
                    >
                      <TrendingUp size={18} color="#22d3ee" />
                      {!collapsed && <span>SEO Manager</span>}
                    </button>

                    <button
                      onClick={() => setActivePanel('admin')}
                      data-testid="sidebar-admin-btn"
                      style={{ width: '100%', padding: collapsed ? '10px 12px' : '8px 24px', display: 'flex', alignItems: 'center', gap: '12px', background: activePanel === 'admin' ? '#334155' : 'transparent', border: 'none', color: '#e2e8f0', textAlign: 'left', cursor: 'pointer', fontSize: '12px' }}
                    >
                      <Shield size={18} color="#f59e0b" />
                      {!collapsed && <span>Admin Console</span>}
                    </button>

                    <button
                      onClick={() => setActivePanel('careers')}
                      data-testid="sidebar-careers-btn"
                      style={{ width: '100%', padding: collapsed ? '10px 12px' : '8px 24px', display: 'flex', alignItems: 'center', gap: '12px', background: activePanel === 'careers' ? '#334155' : 'transparent', border: 'none', color: '#a855f7', textAlign: 'left', cursor: 'pointer', fontWeight: 600, fontSize: '12px' }}
                    >
                      <Briefcase size={18} color="#a855f7" />
                      {!collapsed && <span>Careers &amp; Hiring</span>}
                    </button>
                  </>
                )}
              </>
            )}

            <button onClick={() => setActivePanel('settings')} style={{ width: '100%', padding: collapsed ? '10px 12px' : '8px 24px', display: 'flex', alignItems: 'center', gap: '12px', background: activePanel === 'settings' ? '#334155' : 'transparent', border: 'none', color: '#e2e8f0', textAlign: 'left', cursor: 'pointer', fontSize: '12px' }}>
              <Settings size={18} color="#22d3ee" />
              {!collapsed && <span>Settings</span>}
            </button>

            <button onClick={logout} style={{ width: '100%', padding: collapsed ? '10px 12px' : '8px 24px', display: 'flex', alignItems: 'center', gap: '12px', background: 'transparent', border: 'none', color: '#94a3b8', textAlign: 'left', cursor: 'pointer', fontSize: '12px' }}>
              <LogOut size={18} color="#22d3ee" />
              {!collapsed && <span>Log Out</span>}
            </button>
          </div>
        </div>

        {/* MAIN CONTENT */}
        <div style={{ flex: 1, height: '100%', minHeight: 0, padding: '16px 32px', overflowY: 'auto', backgroundColor: '#0f172a' }}>

          {activePanel === 'overview' && (
            <div>
              {/* Business Discovery CTA — shown if not completed */}
              {businessProfile && !businessProfile.completed && (
                <div data-testid="discovery-cta" style={{ backgroundColor: '#22d3ee11', borderRadius: '3px', padding: '18px 22px', marginBottom: '20px', border: '1px solid #22d3ee66', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                  <div>
                    <div style={{ color: '#22d3ee', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Recommended · 2 min</div>
                    <div style={{ color: '#f1f5f9', fontWeight: 600, fontSize: '16px', marginTop: '4px' }}>Tell Maven about your business</div>
                    <div style={{ color: '#94a3b8', fontSize: '13px', marginTop: '2px' }}>I&apos;ll generate a custom strategy &amp; personalize every app for you.</div>
                  </div>
                  <button
                    onClick={() => { sessionStorage.removeItem('discovery_skipped'); setShowDiscovery(true); }}
                    data-testid="start-discovery-btn"
                    style={{ backgroundColor: '#22d3ee', color: '#0f172a', border: 'none', padding: '10px 18px', borderRadius: '3px', fontWeight: 700, cursor: 'pointer', fontSize: '13px' }}
                  >
                    Start discovery →
                  </button>
                </div>
              )}

              {/* Required Channels CTA — shown when user has a strategy with unconnected channels */}
              <RequiredChannelsCard onGoToChannels={() => setActivePanel('channels')} />

              {/* Upgrade Banner */}
              <div style={{ backgroundColor: '#1e2937', borderRadius: '3px', padding: '28px', marginBottom: '28px', border: '1px solid #334155' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '24px' }}>
                  <Sparkles size={52} color="#22d3ee" />
                  <div style={{ flex: 1 }}>
                    <h3 style={{ margin: '0 0 12px 0', fontSize: '24px', color: '#e2e8f0' }}>Ready to unlock more power?</h3>
                    <p style={{ margin: 0, color: '#cbd5e1', lineHeight: '1.6', fontSize: '16px' }}>
                      Upgrade to Creator or Pro plan and get 4× more credits, priority AI processing, and exclusive tools.
                    </p>
                  </div>
                </div>
                <button style={{ marginTop: '24px', backgroundColor: '#22d3ee', color: '#0f172a', border: 'none', padding: '14px 32px', borderRadius: '3px', fontWeight: 700, fontSize: '16px', cursor: 'pointer' }}>
                  Upgrade Now →
                </button>
              </div>

              {/* Persona-Specific AI-Assisted Onboarding Checklist */}
              <div style={{ backgroundColor: '#1e2937', borderRadius: '8px', padding: '24px', marginBottom: '28px', border: '1px solid #334155' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '8px' }}>
                  <h4 style={{ margin: 0, color: '#f1f5f9', fontSize: '16px', fontWeight: 700 }}>
                    {getPersonaMeta(user?.persona).shortLabel} Onboarding ({onboardingProgress}%)
                  </h4>
                  <button
                    type="button"
                    onClick={() => { sessionStorage.removeItem('discovery_skipped'); setShowDiscovery(true); }}
                    style={{ background: 'rgba(34,211,238,0.14)', border: '1px solid rgba(34,211,238,0.35)', color: '#67e8f9', padding: '5px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
                  >
                    AI-Assisted Persona Setup →
                  </button>
                </div>
                <div style={{ height: '8px', backgroundColor: '#334155', borderRadius: '4px', marginBottom: '16px', overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${onboardingProgress}%`, backgroundColor: '#10b981', transition: 'width 0.5s ease' }} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '16px' }}>
                  {getPersonaMeta(user?.persona).onboardingSteps.map((pStep, idx) => (
                    <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', padding: '10px 14px', backgroundColor: 'rgba(34,211,238,0.06)', borderRadius: '6px', border: '1px solid rgba(34,211,238,0.18)', flexWrap: 'wrap' }}>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: '#f1f5f9' }}>{idx + 1}. {pStep.title}</div>
                        <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px' }}>{pStep.desc}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => { sessionStorage.removeItem('discovery_skipped'); setShowDiscovery(true); }}
                        style={{ background: 'transparent', border: '1px solid rgba(168,85,247,0.45)', color: '#e9d5ff', padding: '5px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: 600, cursor: 'pointer' }}
                      >
                        Assist with Maven AI
                      </button>
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {onboardingSteps.map(step => (
                    <div 
                      key={step.id} 
                      onClick={step.action} 
                      style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '12px', 
                        cursor: 'pointer', 
                        padding: '10px 14px', 
                        borderRadius: '3px', 
                        backgroundColor: '#1f293d',
                        border: '1px solid #334155',
                        transition: 'background-color 0.2s'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#2a3a54'}
                      onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#1f293d'}
                    >
                      <div style={{ 
                        width: '20px', 
                        height: '20px', 
                        borderRadius: '3px', 
                        border: '2px solid', 
                        borderColor: step.isCompleted ? '#10b981' : '#64748b',
                        backgroundColor: step.isCompleted ? '#10b981' : 'transparent',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#0f172a',
                        fontSize: '12px',
                        fontWeight: 'bold'
                      }}>
                        {step.isCompleted ? '✓' : ''}
                      </div>
                      <span style={{ 
                        fontSize: '14px', 
                        color: step.isCompleted ? '#94a3b8' : '#e2e8f0', 
                        textDecoration: step.isCompleted ? 'line-through' : 'none' 
                      }}>
                        {step.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Stats & Launch Matrix */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
                
                {/* Credits Left */}
                <div style={{ backgroundColor: '#1e2937', borderRadius: '3px', padding: '24px', border: '1px solid #334155' }}>
                  <h4 style={{ margin: '0 0 16px 0', color: '#64748b', fontSize: '13px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Credits Remaining</h4>
                  <div style={{ fontSize: '48px', fontWeight: 700, color: '#22d3ee' }}>{user?.credits ?? 0}</div>
                  <div style={{ height: '8px', backgroundColor: '#334155', borderRadius: '3px', margin: '16px 0', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${Math.min(100, Math.round(((user?.credits ?? 0) / PLAN_CREDITS[currentPlan]) * 100))}%`, backgroundColor: '#22d3ee' }} />
                  </div>
                  <div style={{ fontSize: '12px', color: '#64748b' }}>Plan capacity: {PLAN_CREDITS[currentPlan]} credits</div>
                </div>

                {/* Sales metric card */}
                <div style={{ backgroundColor: '#1e2937', borderRadius: '3px', padding: '24px', border: '1px solid #334155' }}>
                  <h4 style={{ margin: '0 0 16px 0', color: '#64748b', fontSize: '13px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Sales & CRM Revenue</h4>
                  <div style={{ fontSize: '48px', fontWeight: 700, color: '#10b981' }}>$1,240.00</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', margin: '16px 0 0 0', fontSize: '13px', color: '#10b981' }}>
                    <span>▲ +12.4%</span>
                    <span style={{ color: '#64748b' }}>vs last week</span>
                  </div>
                </div>

                {/* Quick Launch */}
                <div style={{ backgroundColor: '#1e2937', borderRadius: '3px', padding: '24px', border: '1px solid #334155' }}>
                  <h4 style={{ margin: '0 0 16px 0', color: '#64748b', fontSize: '13px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Quick Launch</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(80px, 1fr))', gap: '12px' }}>
                    {visibleApps.map(app => (
                      <div 
                        key={app.id} 
                        onClick={() => openApp(app.id)} 
                        style={{ backgroundColor: '#33415544', border: '1px solid #334155', borderRadius: '3px', padding: '12px', textAlign: 'center', cursor: 'pointer', transition: 'background-color 0.2s' }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#33415588'}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#33415544'}
                      >
                        <app.icon size={28} color={app.color} style={{ margin: '0 auto' }} />
                        <div style={{ fontSize: '11px', marginTop: '8px', color: '#cbd5e1' }}>{app.name}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recent Activity */}
                <div style={{ backgroundColor: '#1e2937', borderRadius: '3px', padding: '24px', gridColumn: 'span 3', border: '1px solid #334155' }}>
                  <h4 style={{ margin: '0 0 16px 0', color: '#64748b', fontSize: '13px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Recent Activity</h4>
                  <p style={{ color: '#e2e8f0', margin: 0, fontSize: '14px' }}>Your recent generations and activity will appear here.</p>
                </div>

              </div>

              {/* ============================================================ */}
              {/* ACCOUNT METRICS — Sales · Users Signed Up · Credits           */}
              {/* ============================================================ */}
              <div style={{ marginTop: '28px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px' }} data-testid="account-metrics-grid">

                {/* Total Sales / Revenue */}
                <div style={{ backgroundColor: '#1e2937', borderRadius: '3px', padding: '22px', border: '1px solid #334155' }} data-testid="metric-revenue">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                    <span style={{ fontSize: '12px', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Revenue (30d)</span>
                    <DollarSign size={18} color="#10b981" />
                  </div>
                  <div style={{ fontSize: '32px', fontWeight: 700, color: '#10b981' }}>
                    ${(analytics?.revenue ?? 0).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
                  </div>
                  <div style={{ fontSize: '12px', color: '#64748b', marginTop: '6px' }}>
                    {analytics ? 'Across all paid transactions' : 'Connect payments to see live data'}
                  </div>
                </div>

                {/* Users Signed Up */}
                <div style={{ backgroundColor: '#1e2937', borderRadius: '3px', padding: '22px', border: '1px solid #334155' }} data-testid="metric-users-signed-up">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                    <span style={{ fontSize: '12px', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      {(user?.role === 'admin' || user?.is_admin) ? 'New Users (30d)' : 'CRM Contacts'}
                    </span>
                    <UserPlus size={18} color="#22d3ee" />
                  </div>
                  <div style={{ fontSize: '32px', fontWeight: 700, color: '#22d3ee' }}>
                    {(user?.role === 'admin' || user?.is_admin) ? (analytics?.new_users ?? 0) : contactsCount}
                  </div>
                  <div style={{ fontSize: '12px', color: '#64748b', marginTop: '6px' }}>
                    {(user?.role === 'admin' || user?.is_admin)
                      ? `Total platform users: ${analytics?.total_users ?? '—'}`
                      : 'People in your network'}
                  </div>
                </div>

                {/* AI Runs This Week */}
                <div style={{ backgroundColor: '#1e2937', borderRadius: '3px', padding: '22px', border: '1px solid #334155' }} data-testid="metric-ai-runs">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                    <span style={{ fontSize: '12px', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>AI Runs (7d)</span>
                    <BarChart3 size={18} color="#f59e0b" />
                  </div>
                  <div style={{ fontSize: '32px', fontWeight: 700, color: '#f59e0b' }}>{userStats?.ai_runs_week ?? 0}</div>
                  <div style={{ fontSize: '12px', color: '#64748b', marginTop: '6px' }}>Active apps: {userStats?.active_apps ?? 0}</div>
                </div>

                {/* Onboarding Completion */}
                <div style={{ backgroundColor: '#1e2937', borderRadius: '3px', padding: '22px', border: '1px solid #334155' }} data-testid="metric-onboarding">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                    <span style={{ fontSize: '12px', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Onboarding</span>
                    <TrendingUp size={18} color="#8b5cf6" />
                  </div>
                  <div style={{ fontSize: '32px', fontWeight: 700, color: '#8b5cf6' }}>{onboardingProgress}%</div>
                  <div style={{ fontSize: '12px', color: '#64748b', marginTop: '6px' }}>{completedStepsCount}/{onboardingSteps.length} steps complete</div>
                </div>
              </div>

              {/* ============================================================ */}
              {/* ANALYTICS — CHARTS                                            */}
              {/* ============================================================ */}
              <div style={{ marginTop: '28px', display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '20px' }} data-testid="analytics-grid">

                {/* 7-Day Activity Area */}
                <div style={{ backgroundColor: '#1e2937', borderRadius: '3px', padding: '24px', border: '1px solid #334155' }} data-testid="chart-activity">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                    <h4 style={{ margin: 0, color: '#f1f5f9', fontSize: '15px', fontWeight: 600 }}>7-Day Activity Trend</h4>
                    <span style={{ fontSize: '11px', color: '#64748b' }}>AI runs · credits used</span>
                  </div>
                  <ResponsiveContainer width="100%" height={240}>
                    <AreaChart data={activitySeries} margin={{ top: 6, right: 6, left: -10, bottom: 0 }}>
                      <defs>
                        <linearGradient id="gradRuns" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.55} />
                          <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="gradCredits" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#10b981" stopOpacity={0.5} />
                          <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="#334155" strokeDasharray="3 3" />
                      <XAxis dataKey="day" stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                      <YAxis stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                      <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: 3, color: '#e2e8f0' }} />
                      <Legend wrapperStyle={{ fontSize: 12, color: '#94a3b8' }} />
                      <Area type="monotone" dataKey="runs" stroke="#22d3ee" strokeWidth={2} fill="url(#gradRuns)" name="AI Runs" />
                      <Area type="monotone" dataKey="credits" stroke="#10b981" strokeWidth={2} fill="url(#gradCredits)" name="Credits Used" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                {/* Onboarding Donut */}
                <div style={{ backgroundColor: '#1e2937', borderRadius: '3px', padding: '24px', border: '1px solid #334155' }} data-testid="chart-onboarding-donut">
                  <h4 style={{ margin: '0 0 14px 0', color: '#f1f5f9', fontSize: '15px', fontWeight: 600 }}>Onboarding Snapshot</h4>
                  <ResponsiveContainer width="100%" height={240}>
                    <PieChart>
                      <Pie
                        data={onboardingPieData}
                        cx="50%" cy="50%" innerRadius={55} outerRadius={85}
                        paddingAngle={3} dataKey="value" stroke="#0f172a"
                      >
                        <Cell fill="#10b981" />
                        <Cell fill="#334155" />
                      </Pie>
                      <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: 3, color: '#e2e8f0' }} />
                      <Legend wrapperStyle={{ fontSize: 12, color: '#94a3b8' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* App-Usage Bar */}
              <div style={{ marginTop: '20px', backgroundColor: '#1e2937', borderRadius: '3px', padding: '24px', border: '1px solid #334155' }} data-testid="chart-app-usage">
                <h4 style={{ margin: '0 0 14px 0', color: '#f1f5f9', fontSize: '15px', fontWeight: 600 }}>App Usage Breakdown</h4>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={appUsageData} margin={{ top: 6, right: 6, left: -10, bottom: 0 }}>
                    <CartesianGrid stroke="#334155" strokeDasharray="3 3" />
                    <XAxis dataKey="name" stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                    <YAxis stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                    <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: 3, color: '#e2e8f0' }} />
                    <Bar dataKey="value" radius={[3, 3, 0, 0]}>
                      {appUsageData.map((entry, i) => (
                        <Cell key={`c-${i}`} fill={APP_COLORS[i % APP_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* ============================================================ */}
              {/* STRATEGY PANEL — Save · Library · Brand Playbook PDF          */}
              {/* ============================================================ */}
              <StrategyPanel
                businessProfile={businessProfile}
                onStrategyChanged={(s) => {
                  // Refetch profile so the strategy banner & PDF reflect the new active strategy
                  api.get('/api/business-profile').then(r => setBusinessProfile(r.data)).catch(() => {});
                }}
              />

              {/* ============================================================ */}
              {/* REPORTS — Import / Export                                     */}
              {/* ============================================================ */}
              <div style={{ marginTop: '28px', backgroundColor: '#1e2937', borderRadius: '3px', padding: '24px', border: '1px solid #334155' }} data-testid="reports-panel">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <h4 style={{ margin: '0 0 4px 0', color: '#f1f5f9', fontSize: '16px', fontWeight: 600 }}>Reports</h4>
                    <p style={{ margin: 0, fontSize: '13px', color: '#94a3b8' }}>Import contacts or export your data as CSV.</p>
                  </div>
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <button
                      onClick={handleExportContacts}
                      data-testid="export-contacts-btn"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', backgroundColor: '#22d3ee', color: '#0f172a', border: 'none', padding: '10px 18px', borderRadius: '3px', fontWeight: 700, cursor: 'pointer', fontSize: '13px' }}
                    >
                      <Download size={16} /> Export Contacts CSV
                    </button>
                    <label
                      data-testid="import-contacts-label"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', backgroundColor: 'transparent', color: '#e2e8f0', border: '1px solid #334155', padding: '10px 18px', borderRadius: '3px', fontWeight: 600, cursor: 'pointer', fontSize: '13px' }}
                    >
                      <Upload size={16} /> {importing ? 'Importing…' : 'Import Contacts CSV'}
                      <input
                        type="file"
                        accept=".csv,text/csv"
                        data-testid="import-contacts-input"
                        style={{ display: 'none' }}
                        onChange={(e) => handleImportContacts(e.target.files?.[0])}
                      />
                    </label>
                    {(user?.role === 'admin' || user?.is_admin) && (
                      <a
                        href={`${api.defaults.baseURL || ''}/api/admin/users/export`}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-testid="export-users-btn"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', backgroundColor: '#8b5cf6', color: '#ffffff', textDecoration: 'none', padding: '10px 18px', borderRadius: '3px', fontWeight: 700, fontSize: '13px' }}
                      >
                        <Download size={16} /> Export All Users CSV
                      </a>
                    )}
                  </div>
                </div>
                {importMsg && (
                  <div style={{ marginTop: '14px', padding: '10px 14px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '3px', color: '#22d3ee', fontSize: '13px' }} data-testid="import-msg">
                    {importMsg}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SETTINGS PANEL */}
          {activePanel === 'settings' && (
            <div style={{ backgroundColor: '#1e2937', borderRadius: '3px', padding: '30px', maxWidth: '900px', margin: '0 auto', border: '1px solid #334155' }}>
              <div style={{ display: 'flex', borderBottom: '1px solid #334155', marginBottom: '24px' }}>
                <button onClick={() => setSettingsTab('profile')} style={{ padding: '12px 28px', background: settingsTab === 'profile' ? '#334155' : 'transparent', border: 'none', color: '#e2e8f0', cursor: 'pointer', fontWeight: settingsTab === 'profile' ? '600' : '400', borderRadius: '3px 3px 0 0' }}>
                  Profile
                </button>
                <button onClick={() => setSettingsTab('billing')} style={{ padding: '12px 28px', background: settingsTab === 'billing' ? '#334155' : 'transparent', border: 'none', color: '#e2e8f0', cursor: 'pointer', fontWeight: settingsTab === 'billing' ? '600' : '400', borderRadius: '3px 3px 0 0' }}>
                  Billing
                </button>
              </div>

              {settingsTab === 'profile' && (
                <div>
                  <h3 style={{ marginBottom: '20px', fontSize: '20px', color: '#f1f5f9' }}>Profile Information</h3>
                  
                  {/* Avatar preset selection */}
                  <div style={{ marginBottom: '24px' }}>
                    <label style={{ display: 'block', marginBottom: '10px', color: '#94a3b8', fontSize: '14px' }}>Select Avatar Preset</label>
                    <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                      {AVATAR_PRESETS.map(preset => {
                        const isSelected = profileForm.avatar === preset.id;
                        return (
                          <div 
                            key={preset.id}
                            onClick={() => setProfileForm(p => ({ ...p, avatar: preset.id }))}
                            style={{
                              padding: '8px 16px',
                              backgroundColor: isSelected ? '#22d3ee22' : '#33415544',
                              border: '2px solid',
                              borderColor: isSelected ? '#22d3ee' : '#334155',
                              borderRadius: '3px',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px',
                              transition: 'all 0.2s'
                            }}
                          >
                            <span style={{ fontSize: '20px' }}>{preset.emoji}</span>
                            <span style={{ fontSize: '13px', color: isSelected ? '#22d3ee' : '#e2e8f0' }}>{preset.label}</span>
                          </div>
                        );
                      })}
                    </div>
                    
                    {/* Custom URL Input */}
                    <div style={{ marginTop: '14px' }}>
                      <span style={{ fontSize: '12px', color: '#64748b' }}>Or enter custom Image URL</span>
                      <input 
                        type="text" 
                        placeholder="https://example.com/avatar.jpg"
                        value={profileForm.avatar && !AVATAR_PRESETS.some(p => p.id === profileForm.avatar) && !profileForm.avatar.startsWith('data:') ? profileForm.avatar : ''}
                        onChange={(e) => setProfileForm(p => ({ ...p, avatar: e.target.value }))}
                        style={{ width: '100%', padding: '10px', background: '#33415544', border: '1px solid #334155', borderRadius: '3px', color: '#e2e8f0', fontSize: '13px', marginTop: '6px' }}
                      />
                    </div>

                    {/* Upload from device — saves to File Manager */}
                    <div style={{ marginTop: '14px' }}>
                      <span style={{ fontSize: '12px', color: '#64748b', display: 'block', marginBottom: 6 }}>Or upload from your device (saved to File Manager → Avatars)</span>
                      <label data-testid="avatar-upload-label"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: '#22d3ee', color: '#0f172a', padding: '8px 14px', borderRadius: '3px', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
                        <Upload size={14} /> Upload image
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
                          data-testid="avatar-upload-input"
                          style={{ display: 'none' }}
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            try {
                              const fd = new FormData();
                              fd.append('file', f);
                              const r = await api.post('/api/user/avatar/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
                              if (r.data?.avatar) {
                                setProfileForm(p => ({ ...p, avatar: r.data.avatar }));
                                alert('Avatar uploaded and saved to File Manager → Avatars.');
                              }
                            } catch (err) {
                              alert('Upload failed: ' + (err.response?.data?.detail || err.message));
                            }
                          }}
                        />
                      </label>
                    </div>

                    {/* Portal preference — show business / music / hospitality apps */}
                    <div style={{ marginTop: '22px', paddingTop: '16px', borderTop: '1px solid #33415555' }}>
                      <div style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 600, marginBottom: 8 }}>Portals to show in your sidebar</div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                        {ALL_PORTALS.map(p => {
                          const enabled = (profileForm.enabled_portals || ['business', 'music']).includes(p.id);
                          const disabled = !p.enabled;
                          return (
                            <button
                              key={p.id}
                              type="button"
                              disabled={disabled}
                              data-testid={`portal-toggle-${p.id}`}
                              onClick={() => {
                                if (disabled) return;
                                setProfileForm(prev => {
                                  const current = prev.enabled_portals || ['business', 'music'];
                                  const next = current.includes(p.id) ? current.filter(x => x !== p.id) : [...current, p.id];
                                  return { ...prev, enabled_portals: next.length === 0 ? ['business'] : next };
                                });
                              }}
                              style={{
                                padding: '8px 14px', borderRadius: '3px', fontWeight: 600, fontSize: 12, cursor: disabled ? 'not-allowed' : 'pointer',
                                background: enabled ? '#22d3ee22' : 'transparent',
                                color: disabled ? '#475569' : enabled ? '#22d3ee' : '#cbd5e1',
                                border: enabled ? '1px solid #22d3ee' : '1px solid #334155',
                                opacity: disabled ? 0.6 : 1,
                              }}
                            >
                              {enabled ? '✓ ' : ''}{p.label}{p.comingSoon ? ' (Coming soon)' : ''}
                            </button>
                          );
                        })}
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748b', marginTop: 8 }}>Show only the apps relevant to your business. You can change this anytime.</div>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
                    <div>
                      <label style={{ display: 'block', marginBottom: '8px', color: '#94a3b8', fontSize: '14px' }}>First Name</label>
                      <input 
                        type="text" 
                        value={profileForm.first_name} 
                        onChange={(e) => setProfileForm(p => ({ ...p, first_name: e.target.value }))}
                        style={{ width: '100%', padding: '12px', background: '#33415544', border: '1px solid #334155', borderRadius: '3px', color: '#e2e8f0' }} 
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', marginBottom: '8px', color: '#94a3b8', fontSize: '14px' }}>Last Name</label>
                      <input 
                        type="text" 
                        value={profileForm.last_name} 
                        onChange={(e) => setProfileForm(p => ({ ...p, last_name: e.target.value }))}
                        style={{ width: '100%', padding: '12px', background: '#33415544', border: '1px solid #334155', borderRadius: '3px', color: '#e2e8f0' }} 
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', marginBottom: '8px', color: '#94a3b8', fontSize: '14px' }}>Email Address</label>
                      <input 
                        type="email" 
                        value={profileForm.email} 
                        onChange={(e) => setProfileForm(p => ({ ...p, email: e.target.value }))}
                        style={{ width: '100%', padding: '12px', background: '#33415544', border: '1px solid #334155', borderRadius: '3px', color: '#e2e8f0' }} 
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', marginBottom: '8px', color: '#94a3b8', fontSize: '14px' }}>Phone Number</label>
                      <input 
                        type="text" 
                        value={profileForm.phone} 
                        onChange={(e) => setProfileForm(p => ({ ...p, phone: e.target.value }))}
                        style={{ width: '100%', padding: '12px', background: '#33415544', border: '1px solid #334155', borderRadius: '3px', color: '#e2e8f0' }} 
                      />
                    </div>
                  </div>

                  {/* Preferred channel for CRM */}
                  <div style={{ marginTop: '24px' }}>
                    <label style={{ display: 'block', marginBottom: '8px', color: '#94a3b8', fontSize: '14px' }}>Preferred Communication Channel (for CRM Sync)</label>
                    <select 
                      value={profileForm.preferred_channel}
                      onChange={(e) => setProfileForm(p => ({ ...p, preferred_channel: e.target.value }))}
                      style={{ width: '100%', padding: '12px', background: '#334155', border: '1px solid #4b5563', borderRadius: '3px', color: '#e2e8f0', fontSize: '14px' }}
                    >
                      <option value="email">Email</option>
                      <option value="whatsapp">WhatsApp</option>
                      <option value="sms">SMS</option>
                    </select>
                  </div>

                  <div style={{ marginTop: '24px' }}>
                    <label style={{ display: 'block', marginBottom: '8px', color: '#94a3b8', fontSize: '14px' }}>Bio</label>
                    <textarea 
                      rows="4" 
                      placeholder="Tell us about yourself..." 
                      value={profileForm.bio}
                      onChange={(e) => setProfileForm(p => ({ ...p, bio: e.target.value }))}
                      style={{ width: '100%', padding: '12px', background: '#33415544', border: '1px solid #334155', borderRadius: '3px', color: '#e2e8f0', resize: 'vertical' }} 
                    />
                  </div>

                  <div style={{ marginTop: '24px', borderTop: '1px solid #334155', paddingTop: '24px' }}>
                    <h4 style={{ marginBottom: '16px', fontSize: '16px', color: '#f1f5f9' }}>Change Password</h4>
                    <div style={{ maxWidth: '400px' }}>
                      <label style={{ display: 'block', marginBottom: '8px', color: '#94a3b8', fontSize: '14px' }}>New Password (leave blank to keep current)</label>
                      <div style={{ position: 'relative' }}>
                        <input 
                          type={showProfilePassword ? 'text' : 'password'} 
                          placeholder="••••••••" 
                          value={profileForm.password}
                          onChange={(e) => setProfileForm(p => ({ ...p, password: e.target.value }))}
                          style={{ width: '100%', padding: '12px 42px 12px 12px', background: '#33415544', border: '1px solid #334155', borderRadius: '3px', color: '#e2e8f0' }} 
                        />
                        <button
                          type="button"
                          onClick={() => setShowProfilePassword(!showProfilePassword)}
                          aria-label={showProfilePassword ? 'Hide password' : 'Show password'}
                          style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '4px', display: 'inline-flex', alignItems: 'center' }}
                        >
                          {showProfilePassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <button 
                    onClick={handleSaveProfile}
                    style={{ marginTop: '32px', backgroundColor: '#22d3ee', color: '#0f172a', border: 'none', padding: '14px 32px', borderRadius: '3px', fontWeight: 700, cursor: 'pointer' }}
                  >
                    Save Profile Changes
                  </button>
                </div>
              )}

              {settingsTab === 'billing' && (
                <div>
                  <h3 style={{ marginBottom: '20px', fontSize: '20px', color: '#f1f5f9' }}>Billing &amp; Credits</h3>
                  {billingNotice && (
                    <div
                      data-testid="billing-notice"
                      style={{
                        padding: '12px 14px',
                        marginBottom: '18px',
                        borderRadius: '6px',
                        fontSize: '13px',
                        backgroundColor:
                          billingNotice.type === 'success'
                            ? 'rgba(16,185,129,0.14)'
                            : billingNotice.type === 'error'
                            ? 'rgba(239,68,68,0.14)'
                            : 'rgba(34,211,238,0.12)',
                        border:
                          billingNotice.type === 'success'
                            ? '1px solid rgba(16,185,129,0.4)'
                            : billingNotice.type === 'error'
                            ? '1px solid rgba(239,68,68,0.4)'
                            : '1px solid rgba(34,211,238,0.4)',
                        color:
                          billingNotice.type === 'success'
                            ? '#34d399'
                            : billingNotice.type === 'error'
                            ? '#fca5a5'
                            : '#bae6fd',
                      }}
                    >
                      {billingNotice.text}
                    </div>
                  )}
                  <div style={{ backgroundColor: '#334155', borderRadius: '3px', padding: '24px', marginBottom: '24px', border: '1px solid #475569' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                      <div>
                        <h4>Current Plan</h4>
                        <p style={{ color: '#22d3ee', fontSize: '22px', fontWeight: 700, margin: '4px 0' }}>{currentPlan.toUpperCase()}</p>
                        <div style={{ fontSize: '13px', color: '#cbd5e1' }}>Available Balance: <strong>{(user?.credits ?? 0).toLocaleString()} credits</strong></div>
                      </div>
                      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => handleBillingCheckout('creator')}
                          style={{ backgroundColor: '#10b981', color: '#0f172a', border: 'none', padding: '10px 18px', borderRadius: '3px', fontWeight: 700, cursor: 'pointer' }}
                        >
                          Buy Creator Pack (+600)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleBillingCheckout('pro')}
                          style={{ backgroundColor: '#22d3ee', color: '#0f172a', border: 'none', padding: '10px 18px', borderRadius: '3px', fontWeight: 700, cursor: 'pointer' }}
                        >
                          Buy Pro Bundle (+2,500)
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate('/pricing')}
                          style={{ backgroundColor: 'transparent', color: '#e2e8f0', border: '1px solid #64748b', padding: '10px 18px', borderRadius: '3px', fontWeight: 600, cursor: 'pointer' }}
                        >
                          Compare Plans →
                        </button>
                      </div>
                    </div>
                  </div>
                  <div style={{ marginBottom: '24px' }}>
                    <h4 style={{ marginBottom: '12px', color: '#f1f5f9' }}>Supported Payment Methods</h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
                      <div style={{ backgroundColor: '#334155', borderRadius: '8px', padding: '20px', border: '1px solid #475569' }}>
                        <div style={{ fontSize: '12px', fontWeight: 700, color: '#22d3ee', textTransform: 'uppercase', marginBottom: '6px' }}>Card &amp; Global Checkout (Stripe &amp; Pesapal)</div>
                        <p style={{ margin: '0 0 12px', color: '#e2e8f0', fontSize: '13px' }}>Visa, Mastercard, Apple Pay, Google Pay &amp; PayPal processed securely at checkout.</p>
                        <button
                          type="button"
                          onClick={() => navigate('/pricing')}
                          style={{ background: 'transparent', border: '1px solid #64748b', color: '#e2e8f0', padding: '8px 18px', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: 600 }}
                        >
                          View Regional Pricing
                        </button>
                      </div>
                      <div style={{ backgroundColor: '#334155', borderRadius: '8px', padding: '20px', border: '1px solid rgba(16,185,129,0.45)' }}>
                        <div style={{ fontSize: '12px', fontWeight: 700, color: '#34d399', textTransform: 'uppercase', marginBottom: '6px' }}>Mobile Payments (M-Pesa / Mobile Money)</div>
                        <p style={{ margin: '0 0 12px', color: '#e2e8f0', fontSize: '13px' }}>
                          {user?.phone ? `Linked: ${user.phone}` : 'No mobile money number linked yet'}
                        </p>
                        <button
                          type="button"
                          onClick={() => setSettingsTab('profile')}
                          style={{ background: 'rgba(16,185,129,0.18)', border: '1px solid #10b981', color: '#34d399', padding: '8px 18px', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: 600 }}
                        >
                          {user?.phone ? 'Change Mobile Number' : 'Link M-Pesa / Mobile Money'}
                        </button>
                      </div>
                    </div>
                  </div>
                  {billingTransactions.length > 0 && (
                    <div style={{ marginBottom: '24px' }}>
                      <h4 style={{ marginBottom: '12px', color: '#f1f5f9' }}>Recent Transactions</h4>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {billingTransactions.slice(0, 6).map((tx, idx) => (
                          <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '6px', fontSize: '13px' }}>
                            <div>
                              <strong style={{ color: '#f1f5f9', textTransform: 'capitalize' }}>{tx.plan || tx.item || 'Payment'}</strong>
                              <span style={{ color: '#94a3b8', marginLeft: '10px' }}>{tx.currency || 'KES'} {tx.amount}</span>
                            </div>
                            <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: tx.status === 'completed' ? '#34d399' : tx.status === 'failed' ? '#f87171' : '#fbbf24' }}>
                              {tx.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  <div style={{ backgroundColor: 'rgba(34,211,238,0.08)', border: '1px solid rgba(34,211,238,0.3)', borderRadius: '8px', padding: '16px', color: '#bae6fd', fontSize: '13px' }}>
                    <strong>Starter Credits:</strong> Every new account receives <strong>150 Free Credits</strong> to test AI tools, Smart CRM reachout, and Distribution Tracker. Paid Creator &amp; Pro credit packs stack and never expire.
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Real apps - full container */}
          {activePanel === 'brandkit' && <div style={{ flex: 1, height: '100%', overflow: 'auto' }}><WizardShell appId="brandkit" appName="Brand Kit AI" color="#10b981" howToTopics={HOW_TO_GUIDES.brandkit} onGoToChannels={() => setActivePanel('channels')}><BrandKitAI /></WizardShell></div>}
          {activePanel === 'social' && <div style={{ flex: 1, height: '100%', overflow: 'auto' }}><WizardShell appId="social" appName="Social AI" color="#f43f5e" howToTopics={HOW_TO_GUIDES.social} onGoToChannels={() => setActivePanel('channels')}><SocialAI /></WizardShell></div>}
          {activePanel === 'crm' && <div style={{ flex: 1, minWidth: 0, maxWidth: '100%', height: '100%', overflowY: 'auto', overflowX: 'hidden' }}><WizardShell appId="crm" appName="Smart CRM" color="#22d3ee" howToTopics={HOW_TO_GUIDES.crm} onGoToChannels={() => setActivePanel('channels')}><SmartCrmStudioPanel /></WizardShell></div>}
          {activePanel === 'filemanager' && <div style={{ flex: 1, height: '100%', overflow: 'auto' }}><FileManager /></div>}
          {activePanel === 'outputs' && <div style={{ flex: 1, height: '100%', overflow: 'auto' }}><AIOutputLibrary /></div>}
          {activePanel === 'contracts' && <div style={{ flex: 1, height: '100%', overflow: 'auto' }}><ContractBuilder /></div>}
          {activePanel === 'pressrelease' && <div style={{ flex: 1, height: '100%', overflow: 'auto' }}><PressReleaseAI /></div>}
          {activePanel === 'invoices' && <div style={{ flex: 1, height: '100%', overflow: 'auto' }}><InvoicePanel /></div>}
          {activePanel === 'merchbrief' && <div style={{ flex: 1, height: '100%', overflow: 'auto' }}><MerchBriefAI /></div>}
          {activePanel === 'grants' && <div style={{ flex: 1, height: '100%', overflow: 'auto' }}><GrantFinder /></div>}
          {activePanel === 'calendar' && <div style={{ flex: 1, height: '100%', overflow: 'auto' }}><ContentCalendar /></div>}
          {activePanel === 'channels' && <div style={{ flex: 1, height: '100%', overflow: 'auto' }}><Channels /></div>}
          {activePanel === 'pos' && <div style={{ flex: 1, height: '100%', overflow: 'auto' }}><POSPanel /></div>}
          {activePanel === 'hosting' && <div style={{ flex: 1, height: '100%', overflow: 'auto' }}><HostingPanel /></div>}
          {activePanel === 'marketplace' && (
            <div style={{ flex: 1, minWidth: 0, maxWidth: '100%', height: '100%', overflowY: 'auto', overflowX: 'hidden', padding: '18px' }}>
              <AppMarketplacePanel onLaunchApp={(panelId) => setActivePanel(panelId)} />
            </div>
          )}
          {isSystemAdmin && (activePanel === 'admin' || activePanel === 'cms' || activePanel === 'seo' || activePanel === 'careers') && (
            <div style={{ flex: 1, height: '100%', overflow: 'auto' }}>
              <AdminPanel
                user={user}
                onBack={() => setActivePanel('overview')}
                initialTab={activePanel === 'cms' ? 'cms' : activePanel === 'seo' ? 'seo' : activePanel === 'careers' ? 'careers' : 'users'}
              />
            </div>
          )}

          {APPS[activePanel] && !['brandkit','social','crm','filemanager','settings','channels','pos','hosting'].includes(activePanel) && (
            <div style={{ flex: 1, height: '100%', overflow: 'auto' }}>
              <WizardShell
                appId={activePanel}
                appName={APPS[activePanel].name}
                color={APPS[activePanel].color}
                howToTopics={HOW_TO_GUIDES[activePanel] || []}
                onGoToChannels={() => setActivePanel('channels')}
              >
                <div style={{ textAlign: 'center', padding: 40 }}>
                  <h3 style={{ color: APPS[activePanel].color, fontSize: 20, marginBottom: 8 }}>{APPS[activePanel].name}</h3>
                  <p style={{ color: '#94a3b8', fontSize: 14 }}>Full advanced interface for this app is being built. Use the Wizard tab above to generate content with Maven.</p>
                </div>
              </WizardShell>
            </div>
          )}
        </div>
      </div>

      {/* Business Discovery Modal — auto-shows on first login until completed */}
      {showDiscovery && (
        <BusinessDiscoveryModal
          onClose={() => { setShowDiscovery(false); sessionStorage.setItem('discovery_skipped', '1'); }}
          onComplete={(strategy) => {
            setShowDiscovery(false);
            sessionStorage.removeItem('discovery_skipped');
            // Refresh local profile state
            api.get('/api/business-profile').then(r => setBusinessProfile(r.data)).catch(() => {});
          }}
        />
      )}
      {/* Payment Checkout Modal */}
      <PaymentModal
        isOpen={!!checkoutPlan}
        onClose={() => setCheckoutPlan(null)}
        plan={checkoutPlan}
        defaultPhone={user?.phone || ''}
        onSuccess={handlePaymentModalSuccess}
      />
    </div>
  );
}

export default Dashboard;