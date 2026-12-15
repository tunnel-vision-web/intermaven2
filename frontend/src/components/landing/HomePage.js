import React, { useState, useEffect, useRef } from 'react';
import { HERO_IMAGES, HERO_FALLBACKS, CAROUSEL_LOGOS } from '../../imageRegistry';
import { Link } from 'react-router-dom';
import { Mail, Check } from 'lucide-react';
import { FlatIcon } from '../FlatIcon';
import LogoCarousel from './LogoCarousel';
import { useRegion } from '../../RegionContext';
import { useCms, CmsText } from '../../cms/CmsContext';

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
  { title: 'Social AI', desc: 'Guided 3-step campaign wizard across 7 platforms and 23 formats — generate hooks, tiered hashtags, AI campaign visuals (1:1, 9:16, 16:9), and schedule directly to your Content Calendar.', link: '/social', icon: 'social', iconColor: '#f43f5e', iconBg: 'rgba(244,63,94,0.12)' },
  { title: 'Brand Kit AI', desc: 'Evaluate your brand name across 6 strategic dimensions and generate positioning statements, 3+ taglines, tone-of-voice principles, personality traits, and colour direction in under 30 seconds.', link: '/brandkit', icon: 'brandkit', iconColor: '#10b981', iconBg: 'rgba(124,111,247,0.12)' },
  { title: 'Smart CRM & Reachout', desc: 'Import email-only target groups via CSV, tailor outreach with persona-adaptive playbooks, preview HTML campaigns & flyers, and track clicks, RSVPs, and attribution synced live with TuneMavens.', link: '/smartcrm', icon: 'crm', iconColor: '#10b981', iconBg: 'rgba(16,185,129,0.12)' },
];

const SLIDE_DURATION = 12000;

function HomePage({ portal = 'music', subdomainPage = null, onOpenAppModal, onOpenAuth, onToast }) {
  const { currency, countryName, country } = useRegion();
  const isWestern = ['US', 'CA', 'GB', 'IE', 'AU', 'NZ', 'FR', 'DE', 'IT', 'ES', 'NL', 'BE', 'SE', 'NO', 'FI', 'DK', 'AT', 'CH', 'PT', 'PL', 'CZ', 'HU', 'GR'].includes(country?.toUpperCase());
  const isUSorCA = ['US', 'CA'].includes(country?.toUpperCase());

  const [currentSlide, setCurrentSlide] = useState(0);
  const [slideState, setSlideState] = useState('in');
  const [progress, setProgress] = useState(0);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterLoading, setNewsletterLoading] = useState(false);
  const [newsletterSuccess, setNewsletterSuccess] = useState(false);
  const [heroOverrides, setHeroOverrides] = useState({});
  const progressRef = useRef(null);
  const timerRef = useRef(null);

  const portalData = PORTALS[portal];

  const localizeSlides = (slidesList) => {
    if (!isWestern || !slidesList) return slidesList;
    return slidesList.map(s => {
      let badge = s.badge || '';
      let h = s.h || '';
      let sText = s.s || '';
      
      badge = badge.replace('Africa', 'Creators').replace('Nairobi', 'Atlanta').replace('Kenya', 'US').replace(/M-Pesa native payments?/gi, 'Card-native payments');
      h = h.replace('Africa', 'Creators').replace('Nairobi', 'Atlanta').replace('Kenya', 'US').replace(/African audiences?/gi, 'creator audiences').replace(/East African/gi, 'US');
      sText = sText
        .replace('African artists', 'independent artists')
        .replace('across Africa and the diaspora', 'globally')
        .replace('Nairobi entrepreneurs', 'modern entrepreneurs')
        .replace(/works natively with M-Pesa, cards, and mobile money/gi, 'works natively with cards, Apple Pay, and digital wallets')
        .replace('M-Pesa, cards, and mobile money', 'cards, PayPal, and mobile pay')
        .replace(/M-Pesa invoices?/gi, 'Card & ACH invoices')
        .replace(/M-Pesa/gi, 'card & digital wallet')
        .replace(/Nairobi and East African/gi, 'US and global creator')
        .replace(/Nairobi and East Africa/gi, 'US and global creator')
        .replace('Nairobi retail', 'modern retail')
        .replace('Nairobi businesses', 'modern businesses')
        .replace(/Nairobi/g, 'US');
      
      return { ...s, badge, h, s: sText };
    });
  };

  let localizedPortalData = { ...portalData };
  if (isWestern) {
    localizedPortalData.slides = localizeSlides(portalData.slides);
    if (portalData.ftitle) {
      localizedPortalData.ftitle = portalData.ftitle.replace('Nairobi', 'US').replace('African', 'independent');
    }
    if (portalData.feats) {
      localizedPortalData.feats = portalData.feats.map(f => ({
        ...f,
        t: (f.t || '').replace(/Nairobi/gi, 'US').replace(/M-Pesa/gi, 'Card & ACH'),
        d: (f.d || '')
          .replace(/Nairobi SMEs and service brands/gi, 'US businesses and service brands')
          .replace(/Pesapal\/M-Pesa and Stripe/gi, 'Stripe, ACH, and card')
          .replace(/M-Pesa/gi, 'Card & ACH')
          .replace(/Nairobi/gi, 'US'),
      }));
    }
    if (portalData.btitle) {
      localizedPortalData.btitle = portalData.btitle.replace('Nairobi', 'Atlanta').replace('African', 'independent');
    }
    if (portalData.bsub) {
      localizedPortalData.bsub = portalData.bsub.replace('Nairobi', 'Atlanta').replace('African', 'independent');
    }
  }

  const pageData = subdomainPage && SUBDOMAIN_PAGES[subdomainPage]
    ? { ...localizedPortalData, ...SUBDOMAIN_PAGES[subdomainPage] }
    : localizedPortalData;
  const slides = pageData.slides || localizedPortalData.slides;
  const carouselItems = pageData.carousel || CAROUSEL_LOGOS[subdomainPage] || CAROUSEL_LOGOS[portal] || [];

  // Declare hero and slide variables BEFORE any useEffect or function that uses them
  const heroImageKey = portal === 'music' ? 'intermavenmusic' : 'intermaven';
  const heroOverrideKey = subdomainPage || portal;
  const heroOverride = heroOverrides[heroOverrideKey] || {};
  const heroImages = HERO_IMAGES[heroImageKey] || [];
  const heroFallbacks = Array.isArray(heroOverride.heroFallbacks) && heroOverride.heroFallbacks.length > 0
    ? heroOverride.heroFallbacks
    : HERO_FALLBACKS[heroImageKey] || [];
  const heroBackgrounds = Array.from({ length: 3 }, (_, index) => {
    const imageIndex = heroImages.length ? index % heroImages.length : -1;
    const heroImage = imageIndex >= 0 ? heroImages[imageIndex] : '';
    const fallback = heroFallbacks[index] || heroFallbacks[0] || '';
    return heroImage ? `url(${heroImage}), ${fallback}` : fallback;
  });
  const currentHeroImageIndex = heroBackgrounds.length ? currentSlide % heroBackgrounds.length : 0;
  const slidesWithOverride = Array.isArray(heroOverride.slides) && heroOverride.slides.length > 0 ? heroOverride.slides : slides;
  const heroSlides = slidesWithOverride.slice(0, 3);
  const slideCount = heroSlides.length || 1;
  const currentSlideData = heroSlides[currentSlide] || heroSlides[0];

  const handleNewsletterSubmit = async (e) => {
    e.preventDefault();
    if (!newsletterEmail) return;
    
    setNewsletterLoading(true);
    try {
      const API_URL =
        process.env.REACT_APP_BACKEND_URL ||
        (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
          ? 'http://localhost:8005'
          : '');
      const response = await fetch(`${API_URL}/api/newsletter/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newsletterEmail })
      });
      
      if (response.ok) {
        setNewsletterSuccess(true);
        setNewsletterEmail('');
        onToast('Subscribed!', 'You\'ll receive our latest updates.', 'success');
      } else {
        onToast('Subscription failed', 'Please try again later.', 'error');
      }
    } catch (error) {
      onToast('Subscription failed', 'Please try again later.', 'error');
    }
    setNewsletterLoading(false);
  };

  useEffect(() => {
    // Reset on portal or subdomain change
    setCurrentSlide(0);
    setProgress(0);
    setSlideState('in');
  }, [portal, subdomainPage]);

  useEffect(() => {
    const API_URL =
      process.env.REACT_APP_BACKEND_URL ||
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
        ? 'http://localhost:8005'
        : '');
    const fetchSettings = async () => {
      try {
        const response = await fetch(`${API_URL}/api/settings`);
        if (response.ok) {
          const data = await response.json();
          setHeroOverrides(data.hero_content_overrides || {});
        }
      } catch (error) {
        // Keep default content if public settings are unavailable.
      }
    };

    fetchSettings();
  }, []);

  useEffect(() => {
    // Auto-advance slides
    const startTime = Date.now();
    
    const updateProgress = () => {
      const elapsed = Date.now() - startTime;
      const newProgress = Math.min((elapsed / SLIDE_DURATION) * 100, 100);
      setProgress(newProgress);
      
      if (newProgress < 100) {
        progressRef.current = requestAnimationFrame(updateProgress);
      }
    };

    progressRef.current = requestAnimationFrame(updateProgress);

    timerRef.current = setTimeout(() => {
      setSlideState('out');
      setTimeout(() => {
        setCurrentSlide((prev) => (prev + 1) % slideCount);
        setProgress(0);
        setSlideState('in');
      }, 400);
    }, SLIDE_DURATION);

    return () => {
      if (progressRef.current) cancelAnimationFrame(progressRef.current);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [currentSlide, slideCount]);

  const goToSlide = (index) => {
    if (index === currentSlide) return;
    if (progressRef.current) cancelAnimationFrame(progressRef.current);
    if (timerRef.current) clearTimeout(timerRef.current);
    
    setSlideState('out');
    setTimeout(() => {
      setCurrentSlide(index);
      setProgress(0);
      setSlideState('in');
    }, 400);
  };

  const goToPrevSlide = () => {
    goToSlide((currentSlide - 1 + slideCount) % slideCount);
  };

  const goToNextSlide = () => {
    goToSlide((currentSlide + 1) % slideCount);
  };

  const handleFeatureClick = (feat) => {
    if (feat.appId) {
      onOpenAppModal(feat.appId);
    } else if (feat.dash) {
      onToast('Coming soon — join the waitlist!', '', '⏳');
    }
  };

  return (
    <>
      {/* Hero Section */}
      <div className="hw" data-testid="hero-section">
        <div className="bgs">
          {heroBackgrounds.map((img, i) => (
            <div
              key={i}
              className={`bg ${currentHeroImageIndex === i ? 'on' : ''}`}
              style={{
                backgroundImage: img,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }}
            />
          ))}
          <div className="bgo" />
        </div>
        
        <div className="hs">
          <div className="hcont">
            <div className={`he hbadge ${slideState}`}>
              <span 
                className="bdot" 
                style={{ 
                  background: currentSlideData.dot,
                  animation: 'pulse 2s infinite'
                }} 
              />
              <span>{currentSlideData.badge}</span>
            </div>
            <div 
              className={`ht htitle ${slideState}`}
              dangerouslySetInnerHTML={{ __html: currentSlideData.h }}
            />
            <p className={`hp hsub ${slideState}`}>
              {currentSlideData.s}
            </p>
            <div className={`hb hbtns ${slideState}`}>
              <Link 
                to={currentSlideData.b1link} 
                state={currentSlideData.b1link === '/auth' ? { mode: 'register' } : undefined}
                className="hbp"
              >
                {currentSlideData.b1}
              </Link>
              <Link 
                to={currentSlideData.b2link} 
                state={currentSlideData.b2link === '/auth' ? { mode: 'register' } : undefined}
                className="hbg"
              >
                {currentSlideData.b2}
              </Link>
            </div>
          </div>
        </div>
        
        <div className={`sui-arrows ${slideState}`}>
          <button type="button" className="slide-nav prev" onClick={goToPrevSlide} aria-label="Previous slide">‹</button>
          <button type="button" className="slide-nav next" onClick={goToNextSlide} aria-label="Next slide">›</button>
        </div>
        
        <div className={`sui-bottom ${slideState}`}>
          <div className="spr">
            <div 
              className="spb" 
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="sdots">
            {heroSlides.map((_, index) => (
              <button
                key={index}
                type="button"
                className={`sd ${index === currentSlide ? 'on' : ''}`}
                onClick={() => goToSlide(index)}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="logo-carousel-section">
        <div className="cn">
          <div className="sl2">Trusted by</div>
          <LogoCarousel />
          <p className="trusted-ecosystem-note" data-testid="trusted-ecosystem-note">
            One unified login and shared credit wallet across Intermaven, TuneMavens, TuneStream, and SyncMavens — sign in once and spend your credits seamlessly on any platform.
          </p>
        </div>
      </div>

      <div className="home-flagship" data-testid="flagship-apps">
        <div className="cn">
          <div className="sl2">Flagship tools</div>
          <div className="home-flagship-grid">
            {FLAGSHIP_APPS.map((app, idx) => (
              <Link key={idx} to={app.link} className="home-flagship-card">
                <div className="home-flagship-card-icon">
                  <FlatIcon name={app.icon} size={22} color={app.iconColor} />
                </div>
                <div className="home-flagship-card-title">{app.title}</div>
                <div className="home-flagship-card-desc">{app.desc}</div>
                <div className="home-flagship-card-cta">Explore →</div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="fs" data-testid="features-section">
        <div className="cn">
          <div className="sl2">What we build</div>
          <div className="st">{pageData.ftitle}</div>
          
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
                <h3>{feat.t}</h3>
                <p>{feat.d}</p>
                <span 
                  className="ftag" 
                  style={{ background: feat.tb, color: feat.tc }}
                >
                  {feat.tag}
                </span>
              </div>
            ))}
          </div>
          
          <div className="mban">
            <div className="mban-icon">
              <FlatIcon name="rocket" size={24} color="var(--gr)" />
            </div>
            <div style={{ flex: 1 }}>
              <h3>{pageData.btitle}</h3>
              <p>{pageData.bsub}</p>
              <div className="pills">
                {pageData.bpills.map((pill, index) => (
                  <span key={index} className={`pill ${pill.lv ? 'lv' : ''}`}>
                    {pill.l}
                  </span>
                ))}
              </div>
            </div>
            <Link 
              to="/apps" 
              className="hbp" 
              style={{ alignSelf: 'center', whiteSpace: 'nowrap', textDecoration: 'none' }}
            >
              See all apps →
            </Link>
          </div>
          
          {/* Newsletter Signup CTA */}
          <div className="newsletter-cta" data-testid="newsletter-section">
            <div className="newsletter-icon">
              <Mail size={24} />
            </div>
            <h3>Stay in the loop</h3>
            <p>{isWestern ? 'Get the latest AI tools, tips, and updates for creatives. No spam, ever.' : 'Get the latest AI tools, tips, and updates for African creatives. No spam, ever.'}</p>
            <form className="newsletter-form" onSubmit={handleNewsletterSubmit}>
              <input
                type="email"
                placeholder="you@example.com"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                required
                disabled={newsletterSuccess}
                data-testid="newsletter-email"
              />
              <button 
                type="submit" 
                disabled={newsletterLoading || newsletterSuccess}
                data-testid="newsletter-submit"
              >
                {newsletterLoading ? 'Subscribing...' : newsletterSuccess ? 'Subscribed!' : 'Subscribe →'}
              </button>
            </form>
            {newsletterSuccess && (
              <div className="newsletter-success">
                <Check size={14} /> You're on the list!
              </div>
            )}
            <div className="newsletter-count">
              <Check size={12} /> Join 2,500+ creatives already subscribed
            </div>
          </div>

          {/* Payment Methods */}
          <div className="payment-methods" data-testid="payment-methods">
            <p>Secure payments via</p>
            <div className="payment-logos">
              {isWestern ? (
                <>
                  <div className="payment-logo paypal" title="PayPal" style={{ background: '#1c1f2a', padding: '4px 8px', borderRadius: '3px', fontSize: '10px', fontWeight: 'bold', color: '#c084fc', border: '1px solid rgba(124, 111, 247, 0.3)' }}>
                    <span>PayPal</span>
                  </div>
                  <div className="payment-logo visa" title="Visa">
                    <span>VISA</span>
                  </div>
                  <div className="payment-logo mastercard" title="Mastercard">
                    <span>Mastercard</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="payment-logo mpesa" title="M-Pesa">
                    <span>M-PESA</span>
                  </div>
                  <div className="payment-logo visa" title="Visa">
                    <span>VISA</span>
                  </div>
                  <div className="payment-logo mastercard" title="Mastercard">
                    <span>Mastercard</span>
                  </div>
                </>
              )}
            </div>
          </div>
          
          <div className="trust">
            <p>Built for creatives across</p>
            <div className="tlogos">
              {isWestern ? (
                <>
                  <span>Atlanta</span>
                  <span>London</span>
                  <span>New York</span>
                  <span>Toronto</span>
                  <span>Paris</span>
                  <span>Diaspora</span>
                </>
              ) : (
                <>
                  <span>Nairobi</span>
                  <span>Lagos</span>
                  <span>Accra</span>
                  <span>Kampala</span>
                  <span>Dar es Salaam</span>
                  <span>Diaspora</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default HomePage;
