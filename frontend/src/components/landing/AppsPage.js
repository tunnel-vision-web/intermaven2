import PageHeader from './PageHeader';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ALL_APPS } from './AppInfoModal';
import BetaSignupCard, { BETA_APPS } from './BetaSignupCard';
import { FlatIcon } from '../FlatIcon';
import { useRegion } from '../../RegionContext';

const LIVE_APPS = [
  'smartcrm', 'brandkit', 'social', 'calendar', 'musicbio', 'syncpitch',
  'distro', 'catalogue', 'ledger', 'royalties', 'lyrichook', 'tours',
  'merchbrief', 'pos', 'hosting', 'bizpitch', 'contracts', 'pressrelease',
  'invoices', 'grants', 'outputs', 'files',
];

const APP_PAGE_COPY = {
  default: {
    breadcrumb: 'Intermaven › Apps',
    title: 'App Marketplace',
    subtitle: 'Every tool your creative business needs',
  },
  djs: {
    breadcrumb: 'Intermaven › DJs',
    title: 'Tools for DJs & promoters',
    subtitle: 'Apps to help DJs book shows, build brands, and grow audiences.',
  },
  labels: {
    breadcrumb: 'Intermaven › Labels',
    title: 'Tools for labels & managers',
    subtitle: 'Apps to help labels sign artists, pitch releases, and run campaigns.',
  },
  producers: {
    breadcrumb: 'Intermaven › Producers',
    title: 'Tools for producers & studios',
    subtitle: 'Apps to promote beats, manage sessions, and grow your production business.',
  },
  mediahouses: {
    breadcrumb: 'Intermaven › Media Houses',
    title: 'Tools for media houses',
    subtitle: 'Apps for music curation, licensing, and brand campaigns.',
  }
};

function AppsPage({ portal = 'music', subdomainPage = null, onOpenAppModal, onOpenAuth, onToast }) {
  const navigate = useNavigate();
  const [activeFilter, setActiveFilter] = useState('all');
  const { country } = useRegion();
  const isWestern = ['US', 'CA', 'GB', 'IE', 'AU', 'NZ', 'FR', 'DE', 'IT', 'ES', 'NL', 'BE', 'SE', 'NO', 'FI', 'DK', 'AT', 'CH', 'PT', 'PL', 'CZ', 'HU', 'GR'].includes((country || '').toUpperCase());
  const scrubAppText = (txt) => {
    if (!isWestern || !txt) return txt;
    return txt
      .replace(/M-Pesa & Card POS Terminal/gi, 'Card & Digital POS Terminal')
      .replace(/Pesapal\/M-Pesa & Stripe/gi, 'Stripe, ACH & card')
      .replace(/Mobile money & card/gi, 'Card, Apple Pay & digital')
      .replace(/Nairobi/gi, 'US')
      .replace(/M-Pesa/gi, 'card & ACH');
  };
  const pageCopy = APP_PAGE_COPY[subdomainPage] || APP_PAGE_COPY.default;

  // Filter apps based on portal
  const portalApps = ALL_APPS.filter(app => 
    app.p === 'both' || app.p === portal
  );

  // Filter apps based on active filter
  const filteredApps = portalApps.filter(app => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'live') return LIVE_APPS.includes(app.id);
    if (activeFilter === 'tunemavens') return (app.ecosystem || '').includes('TuneMavens');
    if (activeFilter === 'ai') return ['smartcrm', 'brandkit', 'musicbio', 'syncpitch', 'social', 'bizpitch', 'pressrelease', 'lyrichook', 'merchbrief', 'grants', 'outputs'].includes(app.id);
    if (activeFilter === 'music') return app.p === 'music' || app.p === 'both';
    if (activeFilter === 'business') return app.p === 'business' || app.p === 'both';
    if (activeFilter === 'brand') return ['brandkit', 'social'].includes(app.id);
    return true;
  });

  const filters = portal === 'music' 
    ? { 'All': 'all', 'Live now': 'live', 'TuneMavens': 'tunemavens', 'AI Tools': 'ai', 'Branding': 'brand' }
    : { 'All': 'all', 'Live now': 'live', 'Business': 'business', 'AI Tools': 'ai' };

  return (
    <>
      {/* Page Header */}
      <PageHeader pageKey="apps" portal={portal} breadcrumb={pageCopy.breadcrumb} title={pageCopy.title} subtitle={pageCopy.subtitle} />

      {/* Apps Content */}
      <div style={{ padding: '28px 0 60px' }}>
        <div className="cn">
          {/* Intro strip */}
          <div style={{ 
            display: 'flex', 
            alignItems: 'flex-start', 
            justifyContent: 'space-between', 
            marginBottom: '24px', 
            flexWrap: 'wrap', 
            gap: '14px' 
          }}>
            <div>
              <div className="sl2">App Marketplace</div>
              <h2 style={{ 
                fontSize: '20px', 
                fontWeight: '800', 
                letterSpacing: '-.3px', 
                marginBottom: '6px' 
              }}>
                Standalone modules. One ecosystem.
              </h2>
              <p style={{ fontSize: '13px', color: 'var(--mu)', maxWidth: '520px' }}>
                Pick only the apps you need. Each runs independently and adds to your dashboard. 
                Start free — no subscriptions, ever.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignSelf: 'flex-end' }}>
              <span style={{ 
                display: 'inline-flex', 
                alignItems: 'center', 
                gap: '5px', 
                padding: '5px 11px', 
                borderRadius: 'var(--r)', 
                background: 'rgba(16,185,129,.1)', 
                border: '1px solid rgba(16,185,129,.3)', 
                fontSize: '10px', 
                fontWeight: '700', 
                color: 'var(--gr)' 
              }}>
                ● Live now
              </span>
              <span style={{ 
                display: 'inline-flex', 
                alignItems: 'center', 
                gap: '5px', 
                padding: '5px 11px', 
                borderRadius: 'var(--r)', 
                background: 'var(--ca)', 
                border: '1px solid var(--b2)', 
                fontSize: '10px', 
                fontWeight: '700', 
                color: 'var(--mu)' 
              }}>
                ● Coming soon
              </span>
            </div>
          </div>

          {/* Filters */}
          <div className="apf">
            {Object.entries(filters).map(([label, value]) => (
              <button 
                key={value}
                className={`fb ${activeFilter === value ? 'on' : ''}`}
                onClick={() => setActiveFilter(value)}
                data-testid={`filter-${value}`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* App grid */}
          <div className="apg" data-testid="apps-grid">
            {filteredApps.map((app) => {
              const isLive = LIVE_APPS.includes(app.id);
              return (
                <div 
                  key={app.id}
                  className="apc"
                  onClick={() => onOpenAppModal(app.id)}
                  data-testid={`app-card-${app.id}`}
                >
                  <div className="apacc" style={{ background: app.col }} />
                  <div className="aph2">
                    <div className="apiw" style={{ background: `${app.col}20` }}>
                      <FlatIcon name={app.icon} size={18} color={app.col} />
                    </div>
                    <span className={`aps ${isLive ? 'slv' : 'ssn'}`}>
                      {isLive ? 'Live' : 'Soon'}
                    </span>
                  </div>
                  {app.ecosystem && (
                    <div style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: app.ecosystem.includes('TuneMavens') ? '#22d3ee' : '#10b981', marginBottom: '4px' }}>
                      {app.ecosystem}
                    </div>
                  )}
                  <h3>{scrubAppText(app.n)}</h3>
                  <p>{scrubAppText(app.d)}</p>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: 'auto' }} onClick={(e) => e.stopPropagation()}>
                    {app.page ? (
                      <Link to={app.page} className="apa" style={{ textDecoration: 'none' }}>
                        Learn more →
                      </Link>
                    ) : (
                      <button type="button" className="apa" onClick={() => onOpenAppModal(app.id)}>
                        {isLive ? 'Open app' : 'Learn more'} →
                      </button>
                    )}
                    <button
                      type="button"
                      className="apa"
                      style={{ color: '#22d3ee' }}
                      onClick={() => (onOpenAuth ? onOpenAuth(app.id) : navigate('/auth?mode=register'))}
                    >
                      Start free →
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Cross-portal CTA */}
          <div className="acta">
            <h3>{portal === 'music' ? 'Need business tools?' : 'Need creative tools?'}</h3>
            <p>
              {portal === 'music' 
                ? 'POS, invoicing and business AI at intermaven.io.' 
                : 'Brand kits, press kits and sync pitches at tunemavens.com.'}
            </p>
            <button 
              className="hbp"
              onClick={() => onToast('Portal switch coming soon!', '', '🔄')}
            >
              {portal === 'music' ? 'Go to intermaven.io' : 'Go to tunemavens.com'} →
            </button>
          </div>

          {/* Roadmap teaser */}
          <div style={{ 
            marginTop: '32px', 
            background: 'var(--ca)', 
            border: '1px solid var(--b1)', 
            borderRadius: 'var(--r)', 
            padding: '24px' 
          }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px', flexWrap: 'wrap' }}>
              <div style={{ fontSize: '28px' }}>🚀</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '14px', fontWeight: '700', marginBottom: '6px' }}>
                  What's coming next
                </div>
                <p style={{ fontSize: '12px', color: 'var(--mu)', marginBottom: '14px' }}>
                  We ship new apps regularly. Sign up below to get early access.
                </p>
              </div>
            </div>
          </div>

          {/* Beta Signup Cards */}
          <div className="apg" style={{ marginTop: '20px' }} data-testid="beta-cards">
            {Object.keys(BETA_APPS).map(appId => {
              const app = BETA_APPS[appId];
              // Filter by portal
              if (app.portal !== 'both' && app.portal !== portal) return null;
              return (
                <BetaSignupCard 
                  key={appId} 
                  appId={appId} 
                  onToast={onToast}
                />
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}

export default AppsPage;
