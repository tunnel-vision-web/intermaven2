import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Sparkles, ChevronDown, ChevronUp, ArrowRight, Star } from 'lucide-react';
import { INTERMAVEN_LOGO } from '../../imageRegistry';
import { useRegion } from '../../RegionContext';
import Navbar from './Navbar';
import Netbar from './Netbar';
import Footer from './Footer';

// Geo-aware text scrubber — strips Africa/Nairobi/M-Pesa for Western visitors
function localizeForWest(text) {
  if (!text || typeof text !== 'string') return text;
  return text
    .replace(/African creatives and entrepreneurs/gi, 'independent creators and entrepreneurs')
    .replace(/African artists?/gi, 'independent artists')
    .replace(/Nairobi musician/gi, 'Atlanta-based musician')
    .replace(/Afro-soul artist, Nairobi/gi, 'Independent artist, USA')
    .replace(/Fashion brand founder, Nairobi/gi, 'Fashion brand founder, USA')
    .replace(/Producer, Nairobi/gi, 'Producer, USA')
    .replace(/Fintech founder, Nairobi/gi, 'Fintech founder, USA')
    .replace(/Nairobi accelerator/gi, 'US accelerator')
    .replace(/Nairobi and East African/gi, 'US and global creator')
    .replace(/Nairobi and East Africa/gi, 'US and global creator')
    .replace(/East African investment landscape/gi, 'modern investment landscape')
    .replace(/East African/gi, 'US')
    .replace(/Optimal timing for African audiences?/gi, 'Optimal timing for global audiences')
    .replace(/Kenyan telco/gi, 'major brand')
    .replace(/specific to African markets\??/gi, 'tailored to your market?')
    .replace(/optimised for Nairobi and East African brand culture/gi, 'optimised for global creator culture')
    .replace(/thousands of African creatives/gi, 'thousands of creators')
    .replace(/Made with ❤ in Nairobi/gi, 'Made with ❤ for creators worldwide')
    .replace(/M-Pesa native payments?/gi, 'Card-native payments')
    .replace(/M-Pesa, cards, and mobile money/gi, 'cards, Apple Pay, and digital wallets')
    .replace(/M-Pesa invoices?/gi, 'Card & ACH invoices')
    .replace(/M-Pesa/gi, 'card & digital wallet')
    .replace(/Nairobi, Kenya/gi, 'Atlanta, USA')
    .replace(/Nairobi/g, 'Atlanta');
}

function deepLocalize(value, enabled) {
  if (!enabled) return value;
  if (typeof value === 'string') return localizeForWest(value);
  if (Array.isArray(value)) return value.map(v => deepLocalize(v, enabled));
  if (value && typeof value === 'object') {
    const out = {};
    for (const k of Object.keys(value)) out[k] = deepLocalize(value[k], enabled);
    return out;
  }
  return value;
}

// ── App configs ────────────────────────────────────────────────────
const APP_CONFIGS = {
  brandkit: {
    name: 'Brand Kit AI',
    tagline: 'Build your brand identity in 30 seconds',
    description: 'AI-powered brand names, taglines, tone of voice, and colour direction — designed for African creatives and entrepreneurs.',
    color: '#10b981',
    cost: 10,
    icon: '🎨',
    slides: [
      { dot: '#10b981', badge: 'AI Brand Kit', h: 'Build your brand identity in 30 seconds', s: "AI-powered brand names, taglines, tone of voice, and colour direction — designed for African creatives and entrepreneurs.", b1: 'Try free', b1link: '#', b2: 'See features', b2link: '#features' },
      { dot: '#10b981', badge: 'Smart Analysis', h: 'AI evaluates your name across 6 strategic dimensions', s: "Get professional brand analysis that would cost thousands from consultants.", b1: 'Start analysis', b1link: '#', b2: 'View examples', b2link: '#examples' },
      { dot: '#10b981', badge: 'Complete Kit', h: 'From name to positioning in one click', s: "Taglines, tone, colors, personality — everything you need to launch your brand.", b1: 'Generate kit', b1link: '#', b2: 'Pricing', b2link: '#pricing' }
    ],
    backgrounds: [
      "linear-gradient(180deg, rgba(6,8,19,0.45) 0%, rgba(16,185,129,0.22) 50%, #08090d 100%), url('/images/hero/brandkit/hero-1.jpg')",
      "linear-gradient(180deg, rgba(6,8,19,0.45) 0%, rgba(16,185,129,0.28) 50%, #08090d 100%), url('/images/hero/brandkit/hero-2.jpg')",
      "linear-gradient(180deg, rgba(6,8,19,0.45) 0%, rgba(16,185,129,0.32) 50%, #08090d 100%), url('/images/hero/intermaven/hero-3.jpg')"
    ],
    social: {
      twitter: 'https://twitter.com/intermaven_brand',
      instagram: 'https://instagram.com/intermaven_brand',
      linkedin: 'https://linkedin.com/company/intermaven-brand'
    },
    features: [
      { label: 'Brand Name Analysis', desc: 'AI evaluates your name across 6 strategic dimensions' },
      { label: '3+ Tagline Options', desc: 'Each with rationale tailored to your market' },
      { label: 'Tone of Voice Guide', desc: '4 principles defining how your brand speaks' },
      { label: 'Colour Direction', desc: 'Psychology-informed palette for your brand identity' },
      { label: 'Positioning Statement', desc: 'One sentence that defines your market position' },
      { label: 'Brand Personality', desc: '5 adjectives + anti-adjective for clarity' },
    ],
    steps: [
      { title: 'Enter 4 fields', desc: 'Your name, industry, audience, and brand vibe' },
      { title: 'AI generates', desc: 'A complete brand kit in under 30 seconds' },
      { title: 'Copy & use', desc: 'Ready for websites, socials, and marketing materials' },
    ],
    testimonials: [
      { quote: "Brand Kit AI gave me a positioning statement better than what a consultant quoted me KES 30,000 for.", name: 'Amara D.', role: 'Nairobi musician' },
      { quote: "I used to spend days on brand briefs. This does it in a minute.", name: 'Kwame O.', role: 'Creative director, Lagos' },
    ],
    faqs: [
      { q: 'How many credits does one run cost?', a: '10 credits per generation. Free plan includes 150 credits.' },
      { q: 'Can I edit the generated content?', a: 'Yes — everything is plain text you can copy, paste, and customise.' },
      { q: 'What if I don\'t like the results?', a: 'Regenerate with different inputs. Each new run uses 10 credits.' },
      { q: 'Is it specific to African markets?', a: 'Yes — prompts are optimised for Nairobi and East African brand culture.' },
    ],
  },
  musicbio: {
    name: 'EPK (Electronic Press Kit)',
    tagline: 'Your hosted artist EPK, bio & press kit in one link',
    description: 'Build and publish a hosted Electronic Press Kit (intermaven.io/artist/you) with AI-written bios and press narratives, customizable Bold/Minimal/Classic templates, Spotify & YouTube embeds, press quotes, tour dates, booking forms, and view analytics.',
    color: '#22d3ee',
    cost: 15,
    icon: '🎵',
    slides: [
      { dot: '#22d3ee', badge: 'EPK Builder', h: 'Your hosted artist EPK in one shareable link', s: "Publish a custom-themed Electronic Press Kit with AI bios, music embeds, press quotes, tour dates, and a built-in booking form.", b1: 'Build my EPK', b1link: '#', b2: 'See features', b2link: '#features' },
      { dot: '#22d3ee', badge: 'AI Bio & Press Kit', h: 'AI-written bios & press narratives built in', s: "Generate short streaming bios, 250-word EPK bios, 3-paragraph press narratives, and media pitches right inside your EPK.", b1: 'Generate EPK bio', b1link: '#', b2: 'View examples', b2link: '#examples' },
      { dot: '#22d3ee', badge: 'Custom Themes & Analytics', h: 'Bold, Minimal, or Classic — with live analytics', s: "Customize brand colors, connect your own domain, embed Spotify/Apple Music/YouTube, and track EPK views from labels and bookers.", b1: 'Launch EPK', b1link: '#', b2: 'Pricing', b2link: '#pricing' }
    ],
    backgrounds: [
      'linear-gradient(180deg, #22d3ee22 0%, #22d3ee44 50%, #08090d 100%)',
      'linear-gradient(180deg, #22d3ee33 0%, #22d3ee55 50%, #08090d 100%)',
      'linear-gradient(180deg, #22d3ee44 0%, #22d3ee66 50%, #08090d 100%)'
    ],
    social: {
      twitter: 'https://twitter.com/intermaven_music',
      instagram: 'https://instagram.com/intermaven_music',
      linkedin: 'https://linkedin.com/company/intermaven-music'
    },
    features: [
      { label: 'Hosted EPK URL & Custom Domain', desc: 'Publish at intermaven.io/artist/yourname or connect a custom domain' },
      { label: 'AI Bio & Press Narrative', desc: 'Generate short bios, 250-word EPK bios, press narratives & media pitches' },
      { label: '3 Pro Templates & Brand Colors', desc: 'Choose Bold, Minimal, or Classic layouts with custom primary/accent colors' },
      { label: 'Music & Media Embeds', desc: 'Showcase Spotify, Apple Music, YouTube, SoundCloud, and press photos' },
      { label: 'Events, Press Quotes & Booking', desc: 'List upcoming shows, press coverage links, and a direct booking contact form' },
      { label: 'Live EPK Analytics', desc: 'Track page views and engagement from promoters, labels, and journalists' },
    ],
    steps: [
      { title: 'Set up your EPK profile', desc: 'Claim your artist URL, pick a template, and add genre, photos & music links' },
      { title: 'Generate AI bio & press copy', desc: 'Auto-write your short bio, full EPK bio, press narrative, and media pitch' },
      { title: 'Publish & share one link', desc: 'Go live with your hosted EPK, booking form, tour dates, and analytics' },
    ],
    testimonials: [
      { quote: "My Spotify bio went from 2 followers asking 'who is this?' to press requests in one week.", name: 'Savara M.', role: 'Afro-soul artist, Nairobi' },
      { quote: "Finally got on a Kenyan blog playlist after using the media pitch from this tool.", name: 'DJ Kenzo', role: 'DJ & producer, Mombasa' },
    ],
    faqs: [
      { q: 'How much does it cost per generation?', a: '15 credits per run.' },
      { q: 'Can I generate bios for multiple artists?', a: 'Yes — each generation is independent. Just change the inputs.' },
      { q: 'Does it work for podcasters and educators?', a: 'Yes — the tone and format adapt to any creator type.' },
    ],
  },
  social: {
    name: 'Social AI',
    tagline: 'Full-stack social content for every platform',
    description: 'Meta-maximized content engine covering Instagram, Facebook, TikTok, X, LinkedIn, YouTube, and Threads — with hashtag strategy, posting times, and scroll-stopping hooks.',
    color: '#f43f5e',
    cost: 0,
    icon: '📱',
    slides: [
      { dot: '#f43f5e', badge: 'Social AI', h: 'Full-stack social content for every platform', s: "Meta-maximized content engine covering Instagram, Facebook, TikTok, X, LinkedIn, YouTube, and Threads.", b1: 'Try free', b1link: '#', b2: 'See features', b2link: '#features' },
      { dot: '#f43f5e', badge: 'Hashtag Strategy', h: 'Tiered hashtags for maximum reach', s: "High-volume, mid-range, niche, and branded tags optimized for each platform.", b1: 'Generate hashtags', b1link: '#', b2: 'View examples', b2link: '#examples' },
      { dot: '#f43f5e', badge: 'Posting Times', h: 'Optimal timing for African audiences', s: "Platform-specific posting times based on Nairobi and East African engagement data.", b1: 'Get schedule', b1link: '#', b2: 'Pricing', b2link: '#pricing' }
    ],
    backgrounds: [
      'linear-gradient(180deg, #f43f5e22 0%, #f43f5e44 50%, #08090d 100%)',
      'linear-gradient(180deg, #f43f5e33 0%, #f43f5e55 50%, #08090d 100%)',
      'linear-gradient(180deg, #f43f5e44 0%, #f43f5e66 50%, #08090d 100%)'
    ],
    social: {
      twitter: 'https://twitter.com/intermaven_social',
      instagram: 'https://instagram.com/intermaven_social',
      linkedin: 'https://linkedin.com/company/intermaven-social'
    },
    features: [
      { label: '7 Platforms, 23 Formats', desc: 'Reels, carousels, stories, threads, events, ads, and more' },
      { label: 'Meta-Maximized Output', desc: 'Collab posts, Add Yours stickers, Remix prompts, ad targeting' },
      { label: 'Hashtag Strategy', desc: 'Tiered — high-volume, mid-range, niche, and branded tags' },
      { label: 'Optimal Posting Times', desc: 'Nairobi and East Africa audience timing per platform' },
      { label: 'Multiple Variations', desc: '1–5 caption variations per format, ready to A/B test' },
      { label: 'Visual Direction Notes', desc: 'Art direction brief for each piece of content' },
    ],
    steps: [
      { title: 'Pick your platforms', desc: 'Select any combination from 7 platforms and 23 formats' },
      { title: 'Describe your content', desc: 'Topic, goal, audience, and tone' },
      { title: 'Get everything', desc: 'Captions, hashtags, timing, hooks, and platform tips' },
    ],
    testimonials: [
      { quote: "This replaced my social media manager for organic content planning.", name: 'Kezia W.', role: 'Fashion brand founder, Nairobi' },
      { quote: "The Meta-specific tips are gold — engagement on my Reels went up 3x.", name: 'Baraka S.', role: 'Content creator, Dar es Salaam' },
    ],
    faqs: [
      { q: 'Is Social AI really free?', a: 'Yes — 0 credits per generation. Always.' },
      { q: 'Does it handle Facebook ad copy?', a: 'Yes — including audience targeting suggestions for Ads Manager.' },
      { q: 'Can I generate for all platforms at once?', a: 'Yes — select multiple platforms and formats in one run.' },
    ],
  },
  syncpitch: {
    name: 'Sync Pitch AI',
    tagline: 'Get your music into film, TV, and ads',
    description: 'Professional sync licensing pitches built for African artists targeting music supervisors, ad agencies, and brand teams globally.',
    color: '#f59e0b',
    cost: 20,
    icon: '🎬',
    social: {
      twitter: 'https://twitter.com/intermaven_sync',
      instagram: 'https://instagram.com/intermaven_sync',
      linkedin: 'https://linkedin.com/company/intermaven-sync'
    },
    features: [
      { label: '3 Subject Line Options', desc: 'Email subject lines optimised for open rates' },
      { label: 'Pitch Email (200–250 words)', desc: 'Tailored to the specific target — film, TV, or brand' },
      { label: 'Track Description (60 words)', desc: 'Concise, mood-led track summary for licensing databases' },
      { label: '3 Usage Scenarios', desc: 'Specific scene and placement suggestions for your track' },
      { label: 'Rights Summary', desc: 'Clear statement of what rights you\'re offering' },
      { label: 'Target-specific language', desc: 'Film supervisors, ad creatives, and brand teams speak differently' },
    ],
    steps: [
      { title: 'Describe your track', desc: 'Artist, title, genre, and mood' },
      { title: 'Choose your target', desc: 'Film/TV supervisor, ad agency, brand, or documentary' },
      { title: 'Get your pitch', desc: 'Subject lines, full email, track description, usage scenarios' },
    ],
    testimonials: [
      { quote: "Got my first sync placement in a Kenyan telco ad two weeks after using this tool.", name: 'Cedo P.', role: 'Producer, Nairobi' },
      { quote: "The usage scenarios convinced a supervisor my track fit their brief perfectly.", name: 'Niniola A.', role: 'Afrobeats artist' },
    ],
    faqs: [
      { q: 'How much does it cost?', a: '20 credits per pitch.' },
      { q: 'Does it work for instrumentals?', a: 'Yes — just describe the mood and tempo instead of lyrics.' },
      { q: 'Can I pitch the same track to different targets?', a: 'Yes — each run generates a different pitch optimised for that specific target.' },
    ],
  },
  bizpitch: {
    name: 'Pitch Deck AI',
    tagline: 'Investor-ready pitch copy in under a minute',
    description: 'Startup pitch content built for East African investment landscape — angels, banks, government grants, corporate partnerships, and accelerators.',
    color: '#8b5cf6',
    cost: 18,
    icon: '📊',
    social: {
      twitter: 'https://twitter.com/intermaven_pitch',
      instagram: 'https://instagram.com/intermaven_pitch',
      linkedin: 'https://linkedin.com/company/intermaven-pitch'
    },
    features: [
      { label: 'Problem Statement', desc: 'Investor-grade framing of the problem you solve' },
      { label: 'Solution Slide Copy', desc: 'Clear, compelling description of your solution' },
      { label: 'Market Opportunity', desc: 'Data-informed market sizing narrative' },
      { label: 'Traction Section', desc: 'How to present your metrics and milestones' },
      { label: 'Call to Action', desc: 'Specific ask tailored to the investor type' },
      { label: 'Audience-specific language', desc: 'Different framing for angels vs banks vs accelerators' },
    ],
    steps: [
      { title: 'Describe your business', desc: 'Name, sector, problem, and who you\'re pitching' },
      { title: 'AI builds your pitch', desc: '5-section pitch deck content in seconds' },
      { title: 'Drop into your deck', desc: 'Paste into PowerPoint, Google Slides, or Canva' },
    ],
    testimonials: [
      { quote: "Got into a Nairobi accelerator using the pitch copy from this tool as a starting point.", name: 'James K.', role: 'Fintech founder, Nairobi' },
      { quote: "The market opportunity section made our deck sound like we\'d hired a research firm.", name: 'Aisha N.', role: 'AgriTech startup, Kampala' },
    ],
    faqs: [
      { q: 'How much does it cost?', a: '18 credits per generation.' },
      { q: 'Does it generate the slides themselves?', a: 'It generates the text content — you paste it into your preferred design tool.' },
      { q: 'Can I use it for grant applications?', a: 'Yes — select "Government grant" as your audience for grant-specific language.' },
    ],
  },
  smartcrm: {
    name: 'Smart CRM & Reachout',
    tagline: 'Email-Only Target Groups, Persona Playbooks & Tracked Reachout',
    description: 'Shared single-source-of-truth CRM & Reachout engine across Intermaven and TuneMavens — import email-only target groups, generate persona-adaptive campaign copy, preview event flyers, and track full-funnel attribution.',
    color: '#14b8a6',
    cost: 0,
    icon: 'crm',
    slides: [
      { dot: '#14b8a6', badge: 'Smart CRM & Reachout · Beta Free Credits', h: 'Email-only target groups, persona playbooks & tracked reachout', s: "Single source of truth with TuneMavens — segment audiences by persona, preview HTML campaigns, and track clicks, RSVPs, and conversions.", b1: 'Try free (150 Beta Credits)', b1link: '#', b2: 'See features', b2link: '#features' },
      { dot: '#14b8a6', badge: 'CSV Import & Validation', h: 'Clean email-only target groups in seconds', s: "Paste emails or import CSV lists with automatic validation, deduplication, and zero phone/SMS spam.", b1: 'Build target group', b1link: '#', b2: 'View features', b2link: '#features' },
      { dot: '#14b8a6', badge: 'Dual Notifications & Attribution', h: 'Real-time analytics across In-App Inbox & Email', s: "Track sent, delivered, opened, clicked, and replied telemetry across both Intermaven and TuneMavens.", b1: 'Open dashboard', b1link: '#', b2: 'Pricing', b2link: '#pricing' }
    ],
    backgrounds: [
      "linear-gradient(180deg, rgba(6,8,19,0.45) 0%, rgba(20,184,166,0.22) 50%, #08090d 100%), url('/images/hero/crm/hero-1.jpg')",
      "linear-gradient(180deg, rgba(6,8,19,0.45) 0%, rgba(20,184,166,0.28) 50%, #08090d 100%), url('/images/hero/crm/hero-2.jpg')",
      "linear-gradient(180deg, rgba(6,8,19,0.45) 0%, rgba(20,184,166,0.32) 50%, #08090d 100%), url('/images/hero/crm/hero-3.jpg')"
    ],
    social: {
      twitter: 'https://twitter.com/intermaven_crm',
      instagram: 'https://instagram.com/intermaven_crm',
      linkedin: 'https://linkedin.com/company/intermaven-crm'
    },
    features: [
      { label: 'Email-Only Target Groups', desc: 'Create segmented outreach lists or import CSVs with automatic email validation and deduplication' },
      { label: 'Persona-Adaptive Playbooks', desc: 'Tailor campaign tone and CTAs for Creators, Labels, Supervisors, Founders, Merchants, or Sponsors' },
      { label: 'HTML Preview & Event Flyers', desc: 'Preview rendered campaign emails, event flyers, and RSVP/Ticket CTAs before dispatching' },
      { label: 'Tracked Reachout & Attribution', desc: 'Monitor per-recipient clicks, RSVPs, onboarding conversions, and affiliate attribution' },
      { label: 'Unified Contacts & Waitlists', desc: 'Manage 1-to-1 CRM leads, deal stages, and inbound waitlist signups in one workspace' },
      { label: 'Live Sync with TuneMavens', desc: 'Backed by a single shared database — changes in Intermaven or TuneMavens update immediately' },
    ],
    steps: [
      { title: 'Build or import Target Groups', desc: 'Add email-only contacts manually or via CSV import' },
      { title: 'Compose with Persona Playbooks', desc: 'Select your target persona, preview the HTML email, and attach CTAs' },
      { title: 'Dispatch & track attribution', desc: 'Send campaigns and monitor opens, clicks, and conversions in real time' },
    ],
    testimonials: [
      { quote: "Importing our promoter CSV and previewing persona-tailored emails cut our tour outreach time by 80%.", name: 'Nia K.', role: 'Tour manager, Accra' },
      { quote: "Because Intermaven and TuneMavens share the exact same CRM database, our label team never duplicates contacts.", name: 'Isaac M.', role: 'Label operations lead, Lagos' },
    ],
    faqs: [
      { q: 'Does Smart CRM sync with TuneMavens?', a: 'Yes — Intermaven and TuneMavens share the exact same Smart CRM & Reachout backend and database. Any change in one updates the other immediately.' },
      { q: 'What channels does Smart CRM Reachout use?', a: 'Target Groups are strictly email-only (with CSV import & validation) paired with In-App Inbox notifications.' },
      { q: 'How do Beta Free Credits work?', a: 'During our beta phase, every new account receives 150 Free Beta Credits to test Smart CRM, AI tools, and Distribution Tracker.' },
    ],
  },
};

// ── FAQ Item ───────────────────────────────────────────────────────
function FAQItem({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="app-faq-item" onClick={() => setOpen(o => !o)}>
      <div className="app-faq-question">
        <span>{q}</span>
        {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </div>
      {open && <div className="app-faq-answer">{a}</div>}
    </div>
  );
}

// ── Main App Landing Page ─────────────────────────────────────────
function AppLandingPage({ appId, onOpenAuth, onOpenSignIn }) {
  const rawConfig = APP_CONFIGS[appId];
  const { isWestern } = useRegion() || {};
  const config = rawConfig ? deepLocalize(rawConfig, !!isWestern) : rawConfig;
  const navigate = useNavigate();
  const [logoLoaded, setLogoLoaded] = useState(true);
  const [slideState, setSlideState] = useState('in');
  const [currentSlide, setCurrentSlide] = useState(0);
  const [progress, setProgress] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const progressRef = useRef(null);
  const timerRef = useRef(null);

  const slides = config ? config.slides || [] : [];
  const backgrounds = config ? config.backgrounds || [] : [];
  const SLIDE_DURATION = 5000;
  const slideCount = slides.length;
  const currentSlideData = slides[currentSlide];
  const currentBgIndex = backgrounds.length ? currentSlide % backgrounds.length : 0;

  useEffect(() => {
    if (!config) return;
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
  }, [currentSlide, slideCount, config]);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 0);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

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

  if (!config) return <div style={{ padding: 40, color: 'var(--tx)' }}>App not found</div>;

  const { name, color, cost, features, steps, testimonials, faqs, social } = config;

  return (
    <div className={`landing-wrapper app-landing ${scrolled ? 'scrolled' : ''}`}>
      <header className="landing-top-bar">
        <Netbar portal="business" />
        <Navbar onOpenAuth={onOpenAuth} onOpenSignIn={onOpenSignIn} portal="business" />
      </header>

      {/* Hero */}
      <div className="hw" data-testid="hero-section">
        <div className="bgs">
          {backgrounds.map((bg, i) => (
            <div
              key={i}
              className={`bg ${currentBgIndex === i ? 'on' : ''}`}
              style={{
                background: bg,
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
              <button className="hbp" onClick={() => onOpenAuth()}>
                {currentSlideData.b1}
              </button>
              <a href={currentSlideData.b2link} className="hbg">
                {currentSlideData.b2}
              </a>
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
            {slides.map((_, index) => (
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

      {/* How it works */}
      <section className="app-section">
        <h2 className="app-section-title">How it works</h2>
        <div className="app-steps">
          {steps.map((s, i) => (
            <div key={i} className="app-step">
              <div className="app-step-num" style={{ background: `${color}22`, color }}>{i + 1}</div>
              <div className="app-step-title">{s.title}</div>
              <div className="app-step-desc">{s.desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* What you get */}
      <section className="app-section alt">
        <h2 className="app-section-title">What you get</h2>
        <div className="app-features-grid">
          {features.map((f, i) => (
            <div key={i} className="app-feature-card">
              <div className="app-feature-dot" style={{ background: color }} />
              <div>
                <div className="app-feature-label">{f.label}</div>
                <div className="app-feature-desc">{f.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section className="app-section">
        <h2 className="app-section-title">Simple pricing</h2>
        <div className="app-pricing-row">
          <div className="app-pricing-cost" style={{ color }}>
            {cost > 0 ? <><Sparkles size={20} /> {cost} credits per run</> : <><Star size={20} /> Always free</>}
          </div>
          <div className="app-pricing-plans">
            {[
              { plan: 'Free', price: 'KES 0', credits: 150, runs: cost > 0 ? Math.floor(150 / cost) : '∞' },
              { plan: 'Creator', price: 'KES 500', credits: 600, runs: cost > 0 ? Math.floor(600 / cost) : '∞', popular: true },
              { plan: 'Pro', price: 'KES 1,500', credits: 2500, runs: cost > 0 ? Math.floor(2500 / cost) : '∞' },
            ].map(p => (
              <div key={p.plan} className={`app-plan-card ${p.popular ? 'popular' : ''}`}>
                {p.popular && <div className="app-plan-badge" style={{ background: color }}>Most popular</div>}
                <div className="app-plan-name">{p.plan}</div>
                <div className="app-plan-price">{p.price}</div>
                <div className="app-plan-credits">{p.credits.toLocaleString()} credits</div>
                <div className="app-plan-runs" style={{ color }}>{p.runs} {cost > 0 ? 'runs' : 'unlimited'}</div>
                <button className="app-plan-btn" style={{ background: p.popular ? color : 'transparent', borderColor: color, color: p.popular ? '#fff' : color }} onClick={() => onOpenAuth()}>
                  Get started
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="app-section alt">
        <h2 className="app-section-title">What creators say</h2>
        <div className="app-testimonials">
          {testimonials.map((t, i) => (
            <div key={i} className="app-testimonial">
              <div className="app-testimonial-stars">{[1,2,3,4,5].map(s => <Star key={s} size={14} fill="#f59e0b" color="#f59e0b" />)}</div>
              <p className="app-testimonial-quote">"{t.quote}"</p>
              <div className="app-testimonial-author">
                <div className="app-testimonial-name">{t.name}</div>
                <div className="app-testimonial-role">{t.role}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="app-section">
        <h2 className="app-section-title">Frequently asked</h2>
        <div className="app-faq">
          {faqs.map((f, i) => <FAQItem key={i} q={f.q} a={f.a} />)}
        </div>
      </section>

      {/* CTA */}
      <section className="app-cta-section" style={{ background: `linear-gradient(135deg, ${color}22, var(--bg))` }}>
        <h2 className="app-cta-title">Ready to {name.split(' ')[0].toLowerCase()}?</h2>
        <p className="app-cta-sub">Join thousands of African creatives using Intermaven</p>
        <button className="app-cta-primary" style={{ background: color }} onClick={() => onOpenAuth()}>
          Get started free <ArrowRight size={16} />
        </button>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="cn">
          <div className="footer-grid">
            <div className="footer-brand">
              <div className="footer-logo">
                INTER<span>MAVEN</span>
              </div>
              <div className="footer-desc">
                AI-powered creative and business tools built for Africa's entrepreneurs and artists.
              </div>
              <div className="footer-badges">
                <span className="fbadge">tunemavens.com</span>
                <span className="fbadge">intermaven.io</span>
              </div>
            </div>
            
            <div className="footer-col">
              <h4>Product</h4>
              <div className="footer-links">
                <a href="/tools" className="footer-link">AI Tools</a>
                <a href="/apps" className="footer-link">App Marketplace</a>
                <a href="/pricing" className="footer-link">Pricing</a>
                <span className="footer-link">API & Developers</span>
              </div>
            </div>
            
            <div className="footer-col">
              <h4>Company</h4>
              <div className="footer-links">
                <a href="/about" className="footer-link">About us</a>
                <a href="/help" className="footer-link">Help Center</a>
                <a href="/forum" className="footer-link">Forum</a>
                <span className="footer-link">Careers</span>
              </div>
            </div>
            
            <div className="footer-col">
              <h4>Follow us</h4>
              <div className="footer-social">
                <a 
                  href={config.social.instagram} 
                  className="sico" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                >
                  📷
                </a>
                <a 
                  href={config.social.twitter} 
                  className="sico" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  aria-label="X (Twitter)"
                >
                  𝕏
                </a>
                <a 
                  href={config.social.linkedin} 
                  className="sico" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  aria-label="LinkedIn"
                >
                  in
                </a>
                <span className="sico">▶</span>
              </div>
              <div className="footer-copy">
                © {new Date().getFullYear()} Intermaven Ltd.<br />
                {isWestern ? 'Atlanta, USA' : 'Nairobi, Kenya'}
              </div>
            </div>
          </div>
          
          <div className="footer-bottom">
            <div className="footer-bottom-links">
              <span className="fbl">Privacy Policy</span>
              <span className="fbl">Terms of Service</span>
              <span className="fbl">Cookie Policy</span>
              <span className="fbl">Refund Policy</span>
            </div>
            <div style={{ fontSize: '11px', color: 'var(--mu2)' }}>
              {isWestern ? 'Made with ❤ in Atlanta' : 'Made with ❤ in Nairobi'}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export { APP_CONFIGS };
export default AppLandingPage;
