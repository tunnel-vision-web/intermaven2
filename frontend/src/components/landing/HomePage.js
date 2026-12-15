import React from 'react';
import { HERO_IMAGES, HERO_FALLBACKS, CAROUSEL_LOGOS } from '../../imageRegistry';
import { Link, useNavigate } from 'react-router-dom';
import { FlatIcon } from '../FlatIcon';
import LogoCarousel from './LogoCarousel';
import { useRegion } from '../../RegionContext';
import { useAuth } from '../../App';

// Portal configurations matching original data.js
const PORTALS = {
  music: {
    badge: 'Music',
    slides: [
      { 
        dot: '#10b981', 
        badge: 'Now live — AI tools for Africa',
        h: 'Build your brand.<br/><em style="color:#c084fc">Grow your career.</em>',
        s: "Intermaven gives musicians and creatives the AI tools to brand, market, and scale — without an agency budget.",
        b1: 'Try AI tools free',
        b1link: '/tools',
        b2: 'See pricing',
        b2link: '/pricing'
      },
      { 
        dot: '#f59e0b', 
        badge: 'For musicians & artists',
        h: 'Your music.<br/><em style="color:#22d3ee">The world\'s stage.</em>',
        s: "From a polished press kit to a Hollywood sync pitch — our AI tools help African artists break through globally.",
        b1: 'Write my press kit',
        b1link: '/tools',
        b2: 'See all apps',
        b2link: '/apps'
      },
      { 
        dot: '#10b981', 
        badge: 'For creative brands',
        h: 'Brand it right.<br/><em style="color:#f59e0b">From day one.</em>',
        s: "Whether you're an artist, studio, or label — generate your full brand kit in seconds.",
        b1: 'Generate brand kit',
        b1link: '/tools',
        b2: 'See all apps',
        b2link: '/apps'
      },
      { 
        dot: '#22d3ee', 
        badge: 'Music & Creative marketplace',
        h: 'One platform.<br/><em style="color:#10b981">Every creative tool.</em>',
        s: "A growing ecosystem of apps built for artists, labels, and creatives across Africa and the diaspora.",
        b1: 'Explore apps',
        b1link: '/apps',
        b2: 'Our story',
        b2link: '/about'
      }
    ],
    ftitle: 'AI tools for every stage of your creative career',
    feats: [
      { icon: 'brandkit', bg: 'rgba(124,111,247,.15)', t: 'AI Brand Kit Generator', d: '6-dimension brand name analysis, positioning statement, 3+ taglines, tone-of-voice rules, and colour direction in under 30 seconds.', tag: 'Free · 10 credits', tc: '#c084fc', tb: 'rgba(124,111,247,.15)', appId: 'brandkit' },
      { icon: 'musicbio', bg: 'rgba(34,211,238,.12)', t: 'EPK (Electronic Press Kit)', d: 'Hosted artist EPK with AI-written bios & press narratives, 3 customizable templates, Spotify/YouTube embeds, press quotes, tour dates, booking form, and analytics.', tag: 'Free · 15 credits', tc: '#22d3ee', tb: 'rgba(34,211,238,.12)', appId: 'musicbio' },
      { icon: 'social', bg: 'rgba(244,63,94,.12)', t: 'Social AI', d: 'Guided 3-step campaign wizard across 7 platforms & 23 formats with AI visuals, tiered hashtags, and Content Calendar scheduling.', tag: 'Free · 2 accounts', tc: '#f43f5e', tb: 'rgba(244,63,94,.12)', appId: 'social' },
      { icon: 'more', bg: 'rgba(16,185,129,.1)', t: 'Full Creative Ecosystem', d: 'Sync Pitch AI, 181-DSP Distribution Tracker, Split Cascade Ledger, Lyric & Hook AI, and Tour Manager — all in one account.', tag: 'Explore apps', tc: 'var(--mu)', tb: 'rgba(255,255,255,.06)', appId: null, dash: true }
    ],
    btitle: 'Music & Creative App Marketplace',
    bsub: 'Standalone modules in a growing ecosystem for African artists.',
    bpills: [
      { l: 'Brand Kit AI', lv: true },
      { l: 'EPK (Electronic Press Kit)', lv: true },
      { l: 'Social AI', lv: true },
      { l: 'Sync Pitch AI', lv: true },
      { l: 'Jakom Music Hub', lv: false }
    ]
  },
  business: {
    badge: 'Business',
    slides: [
      { 
        dot: '#10b981', 
        badge: 'Business tools for Nairobi SMEs',
        h: 'Run your business.<br/><em style="color:#22d3ee">Smarter every day.</em>',
        s: "Intermaven Business gives Nairobi entrepreneurs AI and operational tools to manage, market, and scale.",
        b1: 'See all tools',
        b1link: '/tools',
        b2: 'See pricing',
        b2link: '/pricing'
      },
      { 
        dot: '#22d3ee', 
        badge: 'M-Pesa native payments',
        h: 'Payments built<br/><em style="color:#10b981">for Kenya.</em>',
        s: "Every payment tool on Intermaven Business works natively with M-Pesa, cards, and mobile money.",
        b1: 'Explore POS',
        b1link: '/apps',
        b2: 'Learn more',
        b2link: '/about'
      },
      { 
        dot: '#f59e0b', 
        badge: 'AI tools for Nairobi businesses',
        h: 'Brand your business.<br/><em style="color:#f59e0b">Stand out.</em>',
        s: "AI brand kits, social content, and pitch decks — built for Nairobi retail, food, and service businesses.",
        b1: 'Generate brand kit',
        b1link: '/tools',
        b2: 'See all apps',
        b2link: '/apps'
      },
      { 
        dot: '#a855f7', 
        badge: 'The business app marketplace',
        h: 'One platform.<br/><em style="color:#22d3ee">Every business tool.</em>',
        s: "POS, invoicing, contracts, analytics, scheduling, and AI — all under one roof.",
        b1: 'Explore marketplace',
        b1link: '/apps',
        b2: 'Our story',
        b2link: '/about'
      }
    ],
    ftitle: 'AI and operational tools for Nairobi businesses',
    feats: [
      { icon: 'crm', bg: 'rgba(59,130,246,.15)', t: 'Smart CRM & Reachout', d: 'Import & validate email-only target groups via CSV, run persona-adaptive playbooks, preview HTML campaigns, and track clicks, RSVPs, and full-funnel attribution.', tag: 'Beta Free Credits', tc: '#60a5fa', tb: 'rgba(59,130,246,.15)', appId: 'smartcrm', page: '/smartcrm' },
      { icon: 'brandkit', bg: 'rgba(14,148,153,.15)', t: 'Business Brand Kit AI', d: '6-dimension brand name evaluation, market positioning, 3+ taglines, tone-of-voice principles, and colour psychology built for Nairobi SMEs and service brands.', tag: 'Free · 10 credits', tc: '#22d3ee', tb: 'rgba(14,148,153,.15)', appId: 'brandkit', page: '/brandkit' },
      { icon: 'social', bg: 'rgba(244,63,94,.12)', t: 'Social AI', d: 'Generate multi-variation copy across 7 platforms & 23 formats, create AI campaign visuals (1:1, 9:16, 16:9), apply reusable style presets, and schedule to your Content Calendar.', tag: 'Free · 2 accounts', tc: '#f43f5e', tb: 'rgba(244,63,94,.12)', appId: 'social', page: '/social' },
      { icon: 'invoicing', bg: 'rgba(245,158,11,.15)', t: 'Invoicing & Payments', d: 'Multi-currency client invoicing with Pesapal/M-Pesa and Stripe payment links, automated invoice status tracking, and instant receipt delivery.', tag: 'Beta', tc: '#f59e0b', tb: 'rgba(245,158,11,.15)', appId: 'invoicing' }
    ],
    btitle: 'Business App Marketplace',
    bsub: 'Operational and AI tools for entrepreneurs, agencies, and creators.',
    bpills: [
      { l: 'Smart CRM & Reachout', lv: true },
      { l: 'Brand Kit AI', lv: true },
      { l: 'Social AI', lv: true },
      { l: 'POS System', lv: false },
      { l: 'Contracts', lv: false }
    ]
  }
};

const SUBDOMAIN_PAGES = {
  djs: {
    slides: [
      {
        dot: '#10b981',
        badge: 'For DJs & event curators',
        h: 'Mix your brand.<br/><em style="color:#22d3ee">Own every stage.</em>',
        s: 'DJ-specific tools for bookings, promotions, and music marketing that work across playlists, parties, and press.',
        b1: 'Launch your DJ brand',
        b1link: '/apps',
        b2: 'Explore Social AI',
        b2link: '/tools'
      },
      {
        dot: '#22d3ee',
        badge: 'Grow your fanbase',
        h: 'Promote your sets.<br/><em style="color:#f59e0b">Get more bookings.</em>',
        s: 'Create compelling artist bios, social content, and pitch decks that help DJs win gigs and partnerships.',
        b1: 'Build your promo pack',
        b1link: '/apps',
        b2: 'See featured tools',
        b2link: '/tools'
      },
      {
        dot: '#10b981',
        badge: 'Stay ahead',
        h: 'One platform for<br/><em style="color:#10b981">DJs, promoters, and brands.</em>',
        s: 'Use AI tools, CRM, and content automation to make your DJ business more professional and more profitable.',
        b1: 'Start free',
        b1link: '/auth',
        b2: 'Contact support',
        b2link: '/help'
      }
    ],
    ftitle: 'DJs, promoters and mix-makers need smart music tools',
    btitle: 'Tools built for DJs and event brands',
    bsub: 'From show promotion to social content, use AI and CRM to grow your bookings.',
    carousel: CAROUSEL_LOGOS.djs,
  },
  labels: {
    slides: [
      {
        dot: '#f59e0b',
        badge: 'For record labels',
        h: 'Sign artists.<br/><em style="color:#22d3ee">Scale your roster.</em>',
        s: 'Label-ready tools for press kits, sync pitching, and artist branding across Africa and beyond.',
        b1: 'See label tools',
        b1link: '/apps',
        b2: 'Connect with artists',
        b2link: '/about'
      },
      {
        dot: '#22d3ee',
        badge: 'Manage releases',
        h: 'Release strategy.<br/><em style="color:#10b981">Driven by data.</em>',
        s: 'Create media pitches, social campaigns, and brand assets that put your artists in the right spotlight.',
        b1: 'Generate press kits',
        b1link: '/tools',
        b2: 'Explore CRM',
        b2link: '/apps'
      },
      {
        dot: '#10b981',
        badge: 'Grow in Africa',
        h: 'A label platform for<br/><em style="color:#f59e0b">African music leaders.</em>',
        s: 'Partner with artists, DJs, and media to build a stronger African music economy.',
        b1: 'Start today',
        b1link: '/auth',
        b2: 'Learn more',
        b2link: '/help'
      }
    ],
    ftitle: 'Label operations, artist marketing and distribution tools',
    btitle: 'Tools built for labels and managers',
    bsub: 'Manage artists, launch campaigns, and pitch catalogues with AI support.',
    carousel: CAROUSEL_LOGOS.labels,
  },
  producers: {
    slides: [
      {
        dot: '#22d3ee',
        badge: 'For producers',
        h: 'Publish your sound.<br/><em style="color:#10b981">Build your brand.</em>',
        s: 'Producer-focused tools for demos, social promotion, and sync pitching to labels and brands.',
        b1: 'Promote your beats',
        b1link: '/tools',
        b2: 'See CRM tools',
        b2link: '/apps'
      },
      {
        dot: '#10b981',
        badge: 'Build your catalog',
        h: 'From studio to stage,<br/><em style="color:#f59e0b">connect with artists.</em>',
        s: 'Create compelling portfolio content, brands, and pitches that help producers get noticed.',
        b1: 'Write your bio',
        b1link: '/tools',
        b2: 'Explore brand kit',
        b2link: '/apps'
      },
      {
        dot: '#10b981',
        badge: 'Partner with labels',
        h: 'Smart tools for<br/><em style="color:#22d3ee">production teams.</em>',
        s: 'Leverage AI to build your offer, communicate clearly, and grow your music business.',
        b1: 'Start for free',
        b1link: '/auth',
        b2: 'Contact support',
        b2link: '/help'
      }
    ],
    ftitle: 'Producer and beat-maker tools for modern music businesses',
    btitle: 'Tools built for producers and studios',
    bsub: 'Create, pitch, and promote your production brand with AI-driven content.',
    carousel: CAROUSEL_LOGOS.producers,
  },
  mediahouses: {
    slides: [
      {
        dot: '#10b981',
        badge: 'For media houses',
        h: 'Program music.<br/><em style="color:#10b981">Launch campaigns.</em>',
        s: 'Media-friendly tools for music curation, licensing, and campaign creation across audio and visual channels.',
        b1: 'See music tools',
        b1link: '/apps',
        b2: 'Read our story',
        b2link: '/about'
      },
      {
        dot: '#22d3ee',
        badge: 'Connect brands and artists',
        h: 'Broadcast the right sound<br/><em style="color:#f59e0b">to the right audience.</em>',
        s: 'From licensing pitches to social campaigns, Intermaven helps media houses move music with purpose.',
        b1: 'Build press kits',
        b1link: '/tools',
        b2: 'Explore CRM',
        b2link: '/apps'
      },
      {
        dot: '#10b981',
        badge: 'Scale your channels',
        h: 'One platform for<br/><em style="color:#22d3ee">music operations.</em>',
        s: 'Manage artists, campaigns, and distribution with tools designed for Africa’s creative media ecosystem.',
        b1: 'Start free',
        b1link: '/auth',
        b2: 'Contact support',
        b2link: '/help'
      }
    ],
    ftitle: 'Media houses, studios and brand teams need tailored music tools',
    btitle: 'Tools built for media and music brands',
    bsub: 'Promote music, license tracks, and manage campaigns from a single platform.',
    carousel: CAROUSEL_LOGOS.mediahouses,
  }
};

const FLAGSHIP_APPS = [
  {
    id: 'social',
    title: 'Social AI',
    desc: 'Create posts, hashtags and visuals for 7 platforms, then schedule them.',
    costLabel: '0 credits per run · Free',
    link: '/social',
    icon: 'social',
    iconColor: '#f43f5e',
  },
  {
    id: 'brandkit',
    title: 'Brand Kit AI',
    desc: 'Score your brand name and get taglines, tone of voice and colours in under 30 seconds.',
    costLabel: '10 credits per run',
    link: '/brandkit',
    icon: 'brandkit',
    iconColor: '#10b981',
  },
  {
    id: 'crm',
    title: 'Smart CRM',
    desc: 'Email your contacts, see who clicks and who RSVPs, and follow up.',
    costLabel: 'Free',
    link: '/smartcrm',
    icon: 'crm',
    iconColor: '#10b981',
  },
];

function applyBusinessPlainLanguage(text) {
  if (!text || typeof text !== 'string') return text;
  return text
    .replace(/EPK \(Electronic Press Kit\)/gi, 'Press kit')
    .replace(/Electronic Press Kit/gi, 'Press kit')
    .replace(/\bEPK\b/g, 'Press kit')
    .replace(/\bReachout\b/g, 'Email and WhatsApp outreach')
    .replace(/Beta Credits/gi, 'Free credits')
    .replace(/Persona-adaptive playbooks/gi, 'Ready-made outreach plans')
    .replace(/6-dimension brand analysis/gi, 'A score for your brand name, plus taglines and tone')
    .replace(/6 strategic dimensions/gi, 'brand name strength, taglines, and tone')
    .replace(/Tiered hashtags/gi, 'Hashtags for small, medium and large audiences')
    .replace(/Split Cascade Ledger/gi, 'Automatic payouts to everyone who owns the song');
}

function HomePage({ portal = 'business', subdomainPage = null, onOpenAppModal, onOpenAuth }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { country } = useRegion();
  const isWestern = ['US', 'CA', 'GB', 'IE', 'AU', 'NZ', 'FR', 'DE', 'IT', 'ES', 'NL', 'BE', 'SE', 'NO', 'FI', 'DK', 'AT', 'CH', 'PT', 'PL', 'CZ', 'HU', 'GR'].includes(country?.toUpperCase());

  const portalData = PORTALS[portal] || PORTALS.business;
  const pageData = subdomainPage && SUBDOMAIN_PAGES[subdomainPage]
    ? { ...portalData, ...SUBDOMAIN_PAGES[subdomainPage] }
    : portalData;

  const isMusicPortal = portal === 'music';
  const heroImageKey = isMusicPortal ? 'intermavenmusic' : 'intermaven';
  const heroImages = HERO_IMAGES[heroImageKey] || [];
  const heroFallbacks = HERO_FALLBACKS[heroImageKey] || [];
  const heroBg = heroImages[0]
    ? `url(${heroImages[0]}), ${heroFallbacks[0] || ''}`
    : (heroFallbacks[0] || '');

  const handleStartFree = (appId = null) => {
    if (user) {
      navigate(appId ? `/dashboard?panel=${encodeURIComponent(appId)}` : '/dashboard');
      return;
    }
    if (onOpenAuth) {
      onOpenAuth(typeof appId === 'string' ? appId : null);
    } else {
      navigate(appId ? `/auth?mode=register&next=${encodeURIComponent(`/dashboard?panel=${appId}`)}` : '/auth?mode=register');
    }
  };

  const handleFeatureClick = (feat) => {
    if (feat.appId) {
      onOpenAppModal(feat.appId);
    }
  };

  const displayText = (text) => {
    let out = isMusicPortal ? text : applyBusinessPlainLanguage(text);
    if (isWestern && typeof out === 'string') {
      out = out
        .replace(/Nairobi SMEs and service brands/gi, 'US businesses and service brands')
        .replace(/Pesapal\/M-Pesa and Stripe/gi, 'Stripe, ACH, and card')
        .replace(/M-Pesa/gi, 'Card & ACH')
        .replace(/Nairobi/gi, 'US')
        .replace(/African/gi, 'independent');
    }
    return out;
  };

  return (
    <>
      {/* Hero Section */}
      <div className="hw" data-testid="hero-section">
        <div className="bgs">
          <div
            className="bg on"
            style={{
              backgroundImage: heroBg,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          />
          <div className="bgo" />
        </div>

        <div className="hs">
          <div className="hcont">
            <div className="he hbadge in">
              <span
                className="bdot"
                style={{
                  background: isMusicPortal ? '#f59e0b' : '#22d3ee',
                  animation: 'pulse 2s infinite',
                }}
              />
              <span>
                {isMusicPortal
                  ? 'For artists, producers, DJs & labels'
                  : '150 free credits · Valid 90 days · No card needed'}
              </span>
            </div>
            <h1 className="ht htitle in">
              AI tools to brand, promote and get paid. <em>Free to start.</em>
            </h1>
            <p className="hp hsub in">
              {isMusicPortal
                ? 'For independent artists, producers, DJs, and record labels — including your EPK, social campaigns, and automatic payouts.'
                : 'For entrepreneurs, businesses, founders, and creators.'}
            </p>
            <div className="hb hbtns in">
              <button
                type="button"
                className="hbp"
                onClick={() => handleStartFree()}
                data-testid="hero-start-free"
              >
                Start free
              </button>
              <a
                href="#flagship-tools"
                className="hbg"
                data-testid="hero-see-tools"
              >
                See the tools
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Three Flagship Tools */}
      <div className="home-flagship" id="flagship-tools" data-testid="flagship-apps">
        <div className="cn">
          <div className="sl2">Three tools to start with</div>
          <div className="home-flagship-grid">
            {FLAGSHIP_APPS.map((app) => (
              <div key={app.id} className="home-flagship-card" data-testid={`flagship-card-${app.id}`}>
                <div className="home-flagship-card-icon">
                  <FlatIcon name={app.icon} size={22} color={app.iconColor} />
                </div>
                <Link to={app.link} className="home-flagship-card-title">
                  {app.title}
                </Link>
                <div className="home-flagship-card-desc">{app.desc}</div>
                <div className="home-flagship-cost">{app.costLabel}</div>
                <div className="home-flagship-actions">
                  <button
                    type="button"
                    className="home-flagship-try-btn"
                    onClick={() => handleStartFree(app.id)}
                    data-testid={`try-${app.id}`}
                  >
                    Try it
                  </button>
                  <Link to={app.link} className="home-flagship-card-cta">
                    Learn more →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* How it works + Single Credits Line */}
      <div className="home-how-section" data-testid="how-it-works">
        <div className="cn">
          <div className="sl2">How it works</div>
          <div className="home-how-grid">
            <div className="home-how-step">
              <span className="home-how-num">1</span>
              <div className="home-how-title">Create a free account.</div>
            </div>
            <div className="home-how-step">
              <span className="home-how-num">2</span>
              <div className="home-how-title">Pick a tool.</div>
            </div>
            <div className="home-how-step">
              <span className="home-how-num">3</span>
              <div className="home-how-title">Get your result.</div>
            </div>
          </div>
          <div className="home-credits-banner" data-testid="credits-banner">
            <strong>150 free credits, valid 90 days.</strong> No card needed.
          </div>
        </div>
      </div>

      {/* One Account Across Your Sites */}
      <div className="logo-carousel-section">
        <div className="cn">
          <div className="sl2">One account across your sites</div>
          <LogoCarousel />
          <p className="trusted-ecosystem-note" data-testid="trusted-ecosystem-note">
            One account works across Intermaven, TuneMavens, TuneStream and SyncMavens.
          </p>
        </div>
      </div>

      {/* Capabilities + Bottom Start Free CTA */}
      <div className="fs" data-testid="features-section">
        <div className="cn">
          <div className="sl2">More inside your workspace</div>
          <div className="st">{displayText(pageData.ftitle)}</div>

          <div className="fg">
            {pageData.feats.map((feat, index) => (
              <div
                key={index}
                className="fc"
                onClick={() => handleFeatureClick(feat)}
                data-testid={`feature-card-${index}`}
              >
                <div className="fi2" style={{ background: feat.bg }}>
                  <FlatIcon name={feat.icon} size={20} color={feat.tc} />
                </div>
                <h3>{displayText(feat.t)}</h3>
                <p>{displayText(feat.d)}</p>
                <span
                  className="ftag"
                  style={{ background: feat.tb, color: feat.tc }}
                >
                  {displayText(feat.tag)}
                </span>
              </div>
            ))}
          </div>

          <div className="home-bottom-cta" data-testid="home-bottom-cta">
            <h3>Ready to try Social AI, Brand Kit AI, or Smart CRM?</h3>
            <p>150 free credits, valid 90 days. No card needed.</p>
            <button
              type="button"
              className="hbp"
              onClick={() => handleStartFree()}
              data-testid="bottom-start-free"
            >
              Start free
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

export default HomePage;
