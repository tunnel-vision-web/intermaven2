// Single source of truth for Help & Knowledge Base Articles across Intermaven & TuneMavens.
// Used by HelpPage.js, AppHelpAiControls.js ("Get Help" & "Ask AI"), and Persona Landing Pages ("Recommended Reading").

export const HELP_ARTICLES = [
  {
    slug: 'distribution-tracker-guide',
    appId: 'distro',
    appTitle: 'Distribution Tracker',
    category: 'Distribution',
    portal: 'music',
    readTime: '5 min read',
    title: 'How to Launch a Global Release with Distribution Tracker',
    summary: 'Submit tracks, auto-generate ISRC/UPC codes, inspect DDEX 3.8 manifests, and monitor 150+ DSPs in real time.',
    content: `The Intermaven & TuneMavens Distribution Tracker gives creators and record labels a single radar screen for every release.

1. Create a Release: Enter track title, primary artist, release date, and select selective or worldwide DSP outlets (150+ stores including Spotify, Apple Music, YouTube Music, Boomplay, TikTok, and TuneStream).
2. Auto-Generate ISRC & UPC: Leave ISRC/UPC blank to auto-generate compliant codes, or enter your own.
3. Deliver & Monitor QC: Click Deliver to push your release to selected outlets. Watch live ingestion statuses (Live, Scheduled, Pending, Action Required) and download your DDEX 3.8 manifest sheet anytime.
4. Bulk Deliver & Roster: Labels can deliver multiple releases at once and track roster-wide streams.`,
    suggestedQuestions: [
      'How do I auto-generate an ISRC and UPC code?',
      'What does "Action Required" mean on a DSP outlet?',
      'How do labels use Bulk Deliver and DDEX sheets?',
    ],
  },
  {
    slug: 'smart-crm-reachout',
    appId: 'crm',
    appTitle: 'Smart CRM & Reachout',
    category: 'CRM & Growth',
    readTime: '6 min read',
    title: 'Smart CRM & 5-Step Email Reachout Wizard',
    summary: 'Manage leads, import email-only target groups, select Intermaven personas or product/service categories, and track 90-day attribution.',
    content: `Smart CRM & Reachout unifies contact management, the 5-step Reachout Wizard, and full-funnel attribution across Intermaven.

1. Step 1 — Email-Only Target Groups: Create custom email-only target groups or bulk import CSV/TSV/TXT/JSON lists (phone/SMS/WhatsApp fields are automatically rejected or stripped).
2. Step 2 — Portal-Specific Goal & Theme: Choose Business Persona Onboarding (Founders & SMEs, Retailers & Merchants, Agencies & Managers, Corporate & Brands, Investors & VCs), Products & Services Showcase (Category + Product/Service dropdowns), or Webinars, Demos & Briefings.
3. Step 3 — Rich Compose & Session Save: Write in Visual, HTML, or Split mode, apply Smart Auto-Optimize Copy (Learned Weights), upload images, and save/resume drafts anytime.
4. Step 4 & 5 — Preview, Dispatch & Tracking: Render an exact HTML email preview, dispatch via Resend, use 1-click Retry on failed/unconfigured sends, inspect per-recipient funnel telemetry (Click → RSVP → Onboarding → Spend), and segment warm unconverted clickers into follow-up groups.
5. Direct Messaging & Leads: Manage Audience & Fan Leads, Omnichannel Broadcasts, and 1-to-1 Email (Resend) or WhatsApp (Meta Cloud API / wa.me direct chat) messaging.`,
    suggestedQuestions: [
      'How do Email-Only Target Groups and CSV imports work?',
      'How do I use Product & Service categories in Step 2 of the Reachout Wizard?',
      'How do Campaign Tracking, 1-click Retry, and Warm Unconverted segmentation work?',
    ],
  },
  {
    slug: 'epk-builder-guide',
    appId: 'musicbio',
    appTitle: 'EPK & Music Bio Builder',
    category: 'Creator Tools',
    portal: 'music',
    readTime: '4 min read',
    title: 'Building a Press-Ready EPK That Books Festivals & Sync',
    summary: 'Publish a live, shareable Electronic Press Kit with bio, press photos, streaming embeds, and booking contacts.',
    content: `Your Electronic Press Kit (EPK) is your verified digital calling card across promoters, press, and music supervisors.

1. Complete Bio & Press Quotes: Use Maven AI to polish your artist/brand bio for media and festival buyers.
2. Upload High-Res Press Photos & Audio: Store press shots in your File Manager and link your top tracks.
3. Share Your Public Link: Every EPK gets a clean public URL (/epk/your-handle) ready for booking agents and sync briefs.`,
    suggestedQuestions: [
      'Where do I find my public EPK share link?',
      'How do I update my EPK press photos and bio?',
    ],
  },
  {
    slug: 'brand-kit-guide',
    appId: 'brandkit',
    appTitle: 'Brand Kit AI',
    category: 'AI Tools',
    readTime: '5 min read',
    title: 'Brand Kit AI: Brand Name Score, Taglines, Tone & Colours',
    summary: 'Score your brand name and get taglines, tone of voice, positioning, and colours in under 30 seconds (10 credits per run).',
    content: `Brand Kit AI gives entrepreneurs, businesses, founders, and creators a complete brand foundation in 3 guided steps.

1. Step 1 (Basics & Persona): Enter your brand name, industry, and target audience tailored to your active persona.
2. Step 2 (Vibe & Shared Keywords): Choose a visual vibe (Bold & Disruptive, Minimal & Luxury, etc.) and strategic focus keywords synced with Backend & Admin.
3. Step 3 (Brand Score & Kit): Review your brand name score, 3+ tagline options with rationale, tone-of-voice rules, clickable hex color swatches, positioning statement, and personality traits.
4. Save & Apply: Save any kit to your Brand Kits Library and click "Apply to Profile" to sync your brand name across Social AI and your Press Kit.`,
    suggestedQuestions: [
      'How does Brand Kit AI score my brand name?',
      'How do I save a Brand Kit and apply it to my profile?',
      'How many credits does Brand Kit AI use per run?',
    ],
  },
  {
    slug: 'pitch-deck-guide',
    appId: 'bizpitch',
    appTitle: 'Pitch Deck AI',
    category: 'Fundraising',
    readTime: '5 min read',
    title: 'Crafting a Winning Pitch Deck with Pitch Deck AI',
    summary: 'Structure problem, solution, market size, traction, and ask slides tailored for investors and sponsors.',
    content: `Pitch Deck AI turns your business discovery profile and metrics into a clean investor-ready narrative.

1. Input Business & Traction: Provide your business model, revenue stage, and funding goal.
2. Generate Slide Outline: Get structured copy for all 10–12 core investor slides.
3. Export & Share: Export your deck or present it alongside your Smart CRM deal pipeline.`,
    suggestedQuestions: [
      'What slides does Pitch Deck AI generate?',
      'How do I tailor my deck for VCs vs corporate sponsors?',
    ],
  },
  {
    slug: 'pos-quick-start',
    appId: 'pos',
    appTitle: 'Intermaven POS',
    category: 'POS & Payments',
    readTime: '4 min read',
    title: 'Getting Started with Intermaven POS & Inventory',
    summary: 'Set up products, process in-person or mobile money checkouts, and track daily settlements.',
    content: `Intermaven POS bridges online and in-person commerce for merchants, merch booths, and event organizers.

1. Add Products & SKUs: Set prices, stock counts, and categories.
2. Process Checkout: Ring up orders with mobile money (M-Pesa), card, or cash.
3. Track Settlements: View daily totals and sync buyer contacts into Smart CRM.`,
    suggestedQuestions: [
      'How do I add inventory items to Intermaven POS?',
      'Which payment methods are supported at checkout?',
    ],
  },
  {
    slug: 'sso-ecosystem-guide',
    appId: 'overview',
    appTitle: 'Account & SSO',
    category: 'Account',
    readTime: '3 min read',
    title: 'One Account Across Intermaven, TuneMavens & TuneStream',
    summary: 'How single user login (SSO) works across all Intermaven and TuneMavens apps with shared persona state.',
    content: `Intermaven, TuneMavens, TuneStream, and SyncMavens share a unified identity and MongoDB user directory.

1. Single Login: Sign in once with your email and password on any platform.
2. Unified Persona & Apps: Your active persona, plan, credits, and activated apps stay synchronized everywhere.
3. OIDC/PKCE SSO: Partner apps and local portals authenticate seamlessly via /api/auth/sso.`,
    suggestedQuestions: [
      'Do I need separate accounts for Intermaven and TuneMavens?',
      'How do I switch my active persona?',
    ],
  },
  {
    slug: 'social-ai-guide',
    appId: 'social',
    appTitle: 'Social AI Studio',
    category: 'AI Tools',
    readTime: '5 min read',
    title: 'Using Social AI Studio: 3-Step Wizard, AI Visuals & Content Calendar',
    summary: 'Generate multi-platform copy across 7 platforms & 23 formats, create AI campaign artwork, and schedule posts to your Content Calendar.',
    content: `Social AI Studio combines a guided 3-step Campaign Wizard with AI Visuals, a Content Calendar, and Brand Style Presets.

1. Guided 3-Step Campaign Wizard:
   - Step 1 (Platforms & Formats): Pick from 7 platforms (Instagram, Facebook, Threads, TikTok, X, LinkedIn, YouTube) and 23 formats, or apply 1-click presets ("Recommended for My Persona", "Meta-Max", "Short-Form Video Pack").
   - Step 2 (Goal, Tone & Topic): Choose your campaign goal, tone(s), hooks, hashtags, and best posting times.
   - Step 3 (Output & Schedule): Copy individual platform blocks, export .txt, or click Schedule to send directly to your Content Calendar.
2. AI Visuals Studio & Style Presets: Generate 1:1, 9:16, or 16:9 campaign artwork and save reusable brand style presets.
3. Content Calendar & Recommendations: Manage scheduled posts and get persona-specific growth recommendations.`,
    suggestedQuestions: [
      'How do the 1-click Persona & Meta-Max presets work in Social AI?',
      'How do I schedule generated posts to the Content Calendar?',
      'How do I generate campaign artwork and save Brand Style Presets?',
    ],
  },
  {
    slug: 'sync-licensing-guide',
    appId: 'syncpitch',
    appTitle: 'Sync Pitch AI',
    category: 'Sync',
    portal: 'music',
    readTime: '4 min read',
    title: 'One-Stop Sync Clearance & Licensing Workflows',
    summary: 'Match catalog tracks to film, TV, and ad briefs with clean master and publishing clearance metadata.',
    content: `Sync Pitch AI connects rights holders with music supervisors looking for pre-cleared tracks.

1. Prepare Metadata: Ensure mood, tempo, genre, and split ownership are documented.
2. Match Briefs: Use Sync Pitch AI to craft targeted pitch notes for supervisors.
3. Close Licensing: Track supervisor responses in Smart CRM.`,
    suggestedQuestions: [
      'What makes a track "one-stop" for sync licensing?',
      'How do I pitch a track to a music supervisor?',
    ],
  },
  {
    slug: 'hosting-manager-guide',
    appId: 'hosting',
    appTitle: 'Hosting Manager',
    category: 'Operations',
    readTime: '3 min read',
    title: 'Managing Domains, SSL & Deployments in Hosting Manager',
    summary: 'Monitor custom domains, SSL status, and landing page deployments from your Intermaven dashboard.',
    content: `Hosting Manager lets businesses, labels, and media houses track web properties and custom domains.

1. Connect Domain: Point your A/CNAME records to your deployment target.
2. Verify SSL & Health: Monitor certificate status and uptime directly in the panel.`,
    suggestedQuestions: [
      'How do I connect a custom domain?',
      'How do I check SSL status?',
    ],
  },
  {
    slug: 'beta-free-credits-guide',
    appId: 'overview',
    appTitle: 'Dashboard & Free Credits',
    category: 'Credits & Billing',
    readTime: '3 min read',
    title: 'Using Your 150 Free Credits & Payments',
    summary: 'How your 150 free credits (valid 90 days, no card needed) work across Intermaven & TuneMavens, plus card and mobile billing.',
    content: `Every new Intermaven and TuneMavens account starts with 150 free credits, valid 90 days — no card needed.

1. Flagship Tools: Use your free credits on Brand Kit AI (10 credits per run), Social AI (0 credits / Free), and Smart CRM (Free), as well as other AI tools across your workspace.
2. Payments & Top-Ups: When you are ready to top up or upgrade, pay via Visa/Mastercard, PayPal, or M-Pesa / Mobile Money in Settings → Billing.`,
    suggestedQuestions: [
      'How many free credits do I get and how long are they valid?',
      'How do I top up credits or link a payment method in Billing?',
    ],
  },
  {
    slug: 'file-manager-guide',
    appId: 'filemanager',
    appTitle: 'File Manager',
    category: 'Workspace',
    portal: 'business',
    readTime: '3 min read',
    title: 'Organizing Brand Assets, Pitch Decks & Media in File Manager',
    summary: 'Upload, organize in folders, and share pitch decks, product catalogs, and brand kits across your workspace.',
    content: `File Manager gives your team a centralized cloud vault for pitch decks, product catalogs, brand assets, and client deliverables.

1. Create Folders: Group assets by project, client, campaign, or retail branch.
2. Instant Sharing: Copy secure links or attach files directly into Smart CRM campaigns and Pitch Deck AI.`,
    suggestedQuestions: [
      'What file formats are supported in File Manager?',
      'How do I share workspace folders with clients or team members?',
    ],
  },
  {
    slug: 'channels-integration-guide',
    appId: 'channels',
    appTitle: 'Connected Channels',
    category: 'Integrations',
    readTime: '3 min read',
    title: 'Connecting Email (Resend), WhatsApp & Social Channels',
    summary: 'Link your communication channels so email reachout, WhatsApp direct/Cloud API messaging, and social publishing flow automatically.',
    content: `Connected Channels powers automated notifications and outreach across your workspace.

1. Email via Resend: Verified sender identity powers transactional alerts, 5-step Reachout Wizard campaigns, and dual affiliate notifications.
2. WhatsApp via Meta Cloud API & wa.me: Send direct WhatsApp updates via Meta WhatsApp Cloud API or 1-click wa.me links logged in the communications ledger (no Twilio required).
3. Link Social Accounts: Connect Instagram, TikTok, X, and LinkedIn for one-click Social AI scheduling.`,
    suggestedQuestions: [
      'How do Email (Resend) and WhatsApp (Meta Cloud / wa.me) delivery work?',
      'Which social channels can I connect?',
    ],
  },
  {
    slug: 'settings-persona-guide',
    appId: 'settings',
    appTitle: 'Settings & Billing',
    category: 'Account',
    readTime: '4 min read',
    title: 'Managing Personas, Stripe Billing, Connect Payouts & Mobile Money',
    summary: 'Switch between Business and Creative personas, pay via Stripe or M-Pesa/Pesapal, set up creator payouts, and manage usage-based credits.',
    content: `Your Settings hub controls your cross-platform identity, billing, and payouts across Intermaven, TuneMavens, TuneStream, and SyncMavens.

1. Persona & Portals: Switch your active persona anytime from the top bar or Settings → Profile.
2. Billing & Subscriptions: Purchase credit packs or subscribe to usage-based AI plans via Stripe Checkout (cards, Link, and local payment methods) or M-Pesa / Pesapal, and manage invoices in the Stripe Customer Portal.
3. Creator & Affiliate Payouts (Stripe Connect): Onboard your Stripe Connect payout account to receive tips from TuneStream, sync licensing proceeds, and affiliate payouts directly to your bank.`,
    suggestedQuestions: [
      'How do I switch between Business and Creative personas?',
      'How do I pay with Stripe, M-Pesa, or Pesapal and manage my subscription?',
      'How do creators and affiliates set up Stripe Connect payouts?',
    ],
  },
  {
    slug: 'admin-console-guide',
    appId: 'admin',
    appTitle: 'Admin & Mother-CMS',
    category: 'Administration',
    readTime: '4 min read',
    title: 'Using Admin Console, Analytics, Audit Logs & Mother-CMS',
    summary: 'Manage platform users, grant beta credits, inspect cross-system audit logs, and edit live CMS copy.',
    content: `The Admin Console & Mother-CMS give platform operators full visibility across Intermaven and TuneMavens.

1. User & Credit Management: Inspect users, update plans/personas, and grant beta credits (all actions are audit-logged).
2. Unified Analytics & Audit Log: Monitor signups, AI runs, revenue, and combined audit logs from both platforms.
3. Mother-CMS Studio: Edit live landing page copy and hero overrides without redeploying.`,
    suggestedQuestions: [
      'Where do Admin Audit Logs get recorded?',
      'How do I edit live landing page copy in Mother-CMS?',
    ],
  },
];

const APP_ALIAS_MAP = {
  epk: 'musicbio',
  cms: 'admin',
};

export function getHelpArticleForApp(appId) {
  const resolved = APP_ALIAS_MAP[appId] || appId;
  return HELP_ARTICLES.find((a) => a.appId === resolved) || HELP_ARTICLES[0];
}

export function getHelpArticleBySlug(slug) {
  return HELP_ARTICLES.find((a) => a.slug === slug) || null;
}
