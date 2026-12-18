import {
  INTEL_LIMITS,
  type AdvisorMessage,
  type BrandColor,
  type CompetitorProfile,
  type EventCategory,
  type FinancialImpact,
  type HiringVelocity,
  type IntelligenceEvent,
  type PartnerUser,
  type PredictionKind,
  type SeverityLevel,
  type StrategicPrediction,
  type UserWorkspaceProfile,
} from '../types/intel';

const SESSION_KEY = 'competitoriq_active_partner_v1';
const WORKSPACE_KEY_PREFIX = 'competitoriq_workspace_v1_';

interface WorkspaceData {
  profile: UserWorkspaceProfile | null;
  competitors: CompetitorProfile[];
  events: IntelligenceEvent[];
  predictions: StrategicPrediction[];
  conversations: AdvisorMessage[];
}

type Unsubscribe = () => void;

const listenersByUser = new Map<string, Set<() => void>>();

function notifyUser(userId: string): void {
  const subs = listenersByUser.get(userId);
  if (!subs) return;
  for (const fn of subs) {
    fn();
  }
}

function subscribeUser(userId: string, fn: () => void): Unsubscribe {
  let subs = listenersByUser.get(userId);
  if (!subs) {
    subs = new Set();
    listenersByUser.set(userId, subs);
  }
  subs.add(fn);

  const onStorage = (e: StorageEvent) => {
    if (e.key === `${WORKSPACE_KEY_PREFIX}${userId}`) {
      fn();
    }
  };
  window.addEventListener('storage', onStorage);

  return () => {
    subs?.delete(fn);
    window.removeEventListener('storage', onStorage);
  };
}

function clamp(value: string, max: number): string {
  return value.trim().slice(0, max);
}

function generateId(prefix: string): string {
  const bytes = new Uint8Array(10);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}_${hex}`;
}

function sanitizeUserId(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
  return cleaned || 'guest_partner';
}

function readWorkspace(userId: string): WorkspaceData {
  try {
    const raw = localStorage.getItem(`${WORKSPACE_KEY_PREFIX}${userId}`);
    if (!raw) {
      return {
        profile: null,
        competitors: [],
        events: [],
        predictions: [],
        conversations: [],
      };
    }
    const parsed = JSON.parse(raw) as Partial<WorkspaceData>;
    return {
      profile: parsed.profile ?? null,
      competitors: Array.isArray(parsed.competitors) ? parsed.competitors : [],
      events: Array.isArray(parsed.events) ? parsed.events : [],
      predictions: Array.isArray(parsed.predictions) ? parsed.predictions : [],
      conversations: Array.isArray(parsed.conversations) ? parsed.conversations : [],
    };
  } catch {
    return {
      profile: null,
      competitors: [],
      events: [],
      predictions: [],
      conversations: [],
    };
  }
}

function writeWorkspace(userId: string, data: WorkspaceData): void {
  localStorage.setItem(`${WORKSPACE_KEY_PREFIX}${userId}`, JSON.stringify(data));
  notifyUser(userId);
}

export function getActivePartnerSession(): PartnerUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PartnerUser>;
    if (!parsed.uid || !parsed.displayName) return null;
    return {
      uid: parsed.uid,
      email: parsed.email || 'partner@workspace.local',
      displayName: parsed.displayName,
      companyName: parsed.companyName,
      sector: parsed.sector,
    };
  } catch {
    return null;
  }
}

export function signInPartner(input: {
  displayName: string;
  email?: string;
  companyName?: string;
  sector?: string;
}): PartnerUser {
  const displayName = clamp(input.displayName, INTEL_LIMITS.MAX_NAME) || 'Partner User';
  const email =
    clamp(input.email || '', 254) ||
    `${sanitizeUserId(displayName)}@partner.workspace`;
  const uid = `usr_${sanitizeUserId(email)}`;
  const partner: PartnerUser = {
    uid,
    email,
    displayName,
    companyName: clamp(input.companyName || '', INTEL_LIMITS.MAX_NAME) || undefined,
    sector: clamp(input.sector || '', INTEL_LIMITS.MAX_SECTOR) || undefined,
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(partner));
  return partner;
}

export function signInAsGuest(): PartnerUser {
  return signInPartner({
    displayName: 'Guest Partner',
    email: 'guest@competitoriq.workspace',
    companyName: 'TechNova Partner Group',
    sector: 'B2B SaaS & FinTech Workflow',
  });
}

export function signOutPartner(): void {
  localStorage.removeItem(SESSION_KEY);
}

export function getDisplayName(user: PartnerUser): string {
  return clamp(user.displayName || user.email.split('@')[0] || 'Partner', INTEL_LIMITS.MAX_NAME) || 'Partner';
}

export async function ensureWorkspaceProfile(user: PartnerUser): Promise<UserWorkspaceProfile> {
  const data = readWorkspace(user.uid);
  const now = Date.now();
  const displayName = getDisplayName(user);
  const email = (user.email || 'partner@workspace.local').slice(0, 254);

  if (!data.profile) {
    const profile: UserWorkspaceProfile = {
      userId: user.uid,
      email,
      displayName,
      companyName: user.companyName || 'TechNova Partner Group',
      sector: user.sector || 'B2B SaaS & FinTech Workflow',
      coreAdvantage: 'Fast 15-minute onboarding, transparent pricing, and cumulative AI strategy.',
      createdAt: now,
      updatedAt: now,
    };
    writeWorkspace(user.uid, { ...data, profile });
    return profile;
  }

  const profile: UserWorkspaceProfile = {
    ...data.profile,
    userId: user.uid,
    email,
    displayName,
    companyName: data.profile.companyName || user.companyName || 'TechNova Partner Group',
    sector: data.profile.sector || user.sector || 'B2B SaaS & FinTech Workflow',
    coreAdvantage:
      data.profile.coreAdvantage ||
      'Fast 15-minute onboarding, transparent pricing, and cumulative AI strategy.',
    updatedAt: now,
  };
  writeWorkspace(user.uid, { ...data, profile });
  return profile;
}

export async function updatePartnerProfile(
  userId: string,
  updates: { companyName: string; sector: string; coreAdvantage: string },
): Promise<void> {
  const data = readWorkspace(userId);
  const now = Date.now();
  const profile: UserWorkspaceProfile = {
    userId,
    email: data.profile?.email || 'partner@workspace.local',
    displayName: data.profile?.displayName || 'Partner',
    companyName: clamp(updates.companyName, INTEL_LIMITS.MAX_NAME) || 'Partner Company',
    sector: clamp(updates.sector, INTEL_LIMITS.MAX_SECTOR) || 'Technology',
    coreAdvantage: clamp(updates.coreAdvantage, INTEL_LIMITS.MAX_ADVANTAGE),
    createdAt: data.profile?.createdAt ?? now,
    updatedAt: now,
  };
  writeWorkspace(userId, { ...data, profile });
}

export function subscribeCompetitors(
  userId: string,
  onData: (items: CompetitorProfile[]) => void,
  _onError: (err: Error) => void,
): Unsubscribe {
  const emit = () => {
    const items = [...readWorkspace(userId).competitors];
    items.sort((a, b) => a.name.localeCompare(b.name));
    onData(items);
  };
  emit();
  return subscribeUser(userId, emit);
}

export function subscribeEvents(
  userId: string,
  onData: (items: IntelligenceEvent[]) => void,
  _onError: (err: Error) => void,
): Unsubscribe {
  const emit = () => {
    const items = [...readWorkspace(userId).events];
    items.sort((a, b) => b.eventDate.localeCompare(a.eventDate));
    onData(items);
  };
  emit();
  return subscribeUser(userId, emit);
}

export function subscribePredictions(
  userId: string,
  onData: (items: StrategicPrediction[]) => void,
  _onError: (err: Error) => void,
): Unsubscribe {
  const emit = () => {
    const items = [...readWorkspace(userId).predictions];
    items.sort((a, b) => b.confidence - a.confidence);
    onData(items);
  };
  emit();
  return subscribeUser(userId, emit);
}

export function subscribeConversations(
  userId: string,
  onData: (items: AdvisorMessage[]) => void,
  _onError: (err: Error) => void,
): Unsubscribe {
  const emit = () => {
    const items = [...readWorkspace(userId).conversations];
    items.sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
    onData(items);
  };
  emit();
  return subscribeUser(userId, emit);
}

export async function addCompetitor(
  userId: string,
  payload: {
    name: string;
    website: string;
    sector: string;
    brandColor: BrandColor;
    currentPriceMonthly: number;
    estimatedArr: string;
    hiringVelocity: HiringVelocity;
    marketSharePct: number;
    keyProducts: string;
    summary: string;
  },
): Promise<string> {
  const competitorId = generateId('cmp');
  const now = Date.now();
  const data = readWorkspace(userId);
  const nextItem: CompetitorProfile = {
    id: competitorId,
    userId,
    name: clamp(payload.name, INTEL_LIMITS.MAX_NAME) || 'Unnamed Competitor',
    website: clamp(payload.website, INTEL_LIMITS.MAX_WEBSITE),
    sector: clamp(payload.sector, INTEL_LIMITS.MAX_SECTOR) || 'SaaS',
    brandColor: payload.brandColor,
    currentPriceMonthly: Math.max(0, Math.min(100000, Number(payload.currentPriceMonthly) || 0)),
    estimatedArr: clamp(payload.estimatedArr, INTEL_LIMITS.MAX_ARR),
    hiringVelocity: payload.hiringVelocity,
    marketSharePct: Math.max(0, Math.min(100, Number(payload.marketSharePct) || 0)),
    keyProducts: clamp(payload.keyProducts, INTEL_LIMITS.MAX_PRODUCTS),
    summary: clamp(payload.summary, INTEL_LIMITS.MAX_SUMMARY),
    isDemo: false,
    createdAt: now,
    updatedAt: now,
  };
  writeWorkspace(userId, {
    ...data,
    competitors: [...data.competitors, nextItem],
  });
  return competitorId;
}

export async function removeCompetitor(userId: string, competitorId: string): Promise<void> {
  const data = readWorkspace(userId);
  writeWorkspace(userId, {
    ...data,
    competitors: data.competitors.filter((c) => c.id !== competitorId),
  });
}

export async function addIntelligenceEvent(
  userId: string,
  payload: {
    competitorId: string;
    competitorName: string;
    category: EventCategory;
    title: string;
    detail: string;
    financialImpact: FinancialImpact;
    priceSnapshot: number;
    eventDate: string;
    sourceUrl: string;
    verified: boolean;
  },
): Promise<string> {
  const eventId = generateId('evt');
  const now = Date.now();
  const data = readWorkspace(userId);
  const nextEvent: IntelligenceEvent = {
    id: eventId,
    userId,
    competitorId: payload.competitorId,
    competitorName: clamp(payload.competitorName, INTEL_LIMITS.MAX_NAME),
    category: payload.category,
    title: clamp(payload.title, INTEL_LIMITS.MAX_TITLE),
    detail: clamp(payload.detail, INTEL_LIMITS.MAX_DETAIL),
    financialImpact: payload.financialImpact,
    priceSnapshot: Math.max(0, Math.min(100000, Number(payload.priceSnapshot) || 0)),
    eventDate: clamp(payload.eventDate, 20) || new Date().toISOString().slice(0, 10),
    sourceUrl: clamp(payload.sourceUrl, INTEL_LIMITS.MAX_URL),
    verified: payload.verified,
    isDemo: false,
    createdAt: now,
  };
  writeWorkspace(userId, {
    ...data,
    events: [...data.events, nextEvent],
  });
  return eventId;
}

export async function removeIntelligenceEvent(userId: string, eventId: string): Promise<void> {
  const data = readWorkspace(userId);
  writeWorkspace(userId, {
    ...data,
    events: data.events.filter((e) => e.id !== eventId),
  });
}

export async function replacePredictions(
  userId: string,
  _existingIds: string[],
  nextPredictions: Array<{
    kind: PredictionKind;
    title: string;
    summary: string;
    confidence: number;
    severity: SeverityLevel;
    horizon: string;
    suggestedAction: string;
    evidenceTitles: string;
  }>,
): Promise<void> {
  const now = Date.now();
  const data = readWorkspace(userId);
  const mapped: StrategicPrediction[] = nextPredictions.slice(0, 16).map((item) => ({
    id: generateId('prd'),
    userId,
    kind: item.kind,
    title: clamp(item.title, INTEL_LIMITS.MAX_TITLE) || 'Strategic Finding',
    summary: clamp(item.summary, INTEL_LIMITS.MAX_DETAIL),
    confidence: Math.max(0, Math.min(100, Math.round(item.confidence || 0))),
    severity: item.severity,
    horizon: clamp(item.horizon, INTEL_LIMITS.MAX_HORIZON),
    suggestedAction: clamp(item.suggestedAction, INTEL_LIMITS.MAX_ACTION),
    evidenceTitles: clamp(item.evidenceTitles, INTEL_LIMITS.MAX_EVIDENCE),
    createdAt: now,
  }));
  writeWorkspace(userId, {
    ...data,
    predictions: mapped,
  });
}

export async function appendAdvisorConversation(
  userId: string,
  userQuestion: string,
  advisorReply: {
    text: string;
    forecastSummary: string;
    confidence: number;
    recommendedAction: string;
  },
): Promise<void> {
  const now = Date.now();
  const data = readWorkspace(userId);
  const userMsg: AdvisorMessage = {
    id: generateId('msg'),
    userId,
    role: 'user',
    text: clamp(userQuestion, INTEL_LIMITS.MAX_MESSAGE) || 'Question',
    forecastSummary: '',
    confidence: 100,
    recommendedAction: '',
    createdAt: now,
  };
  const advisorMsg: AdvisorMessage = {
    id: generateId('msg'),
    userId,
    role: 'advisor',
    text: clamp(advisorReply.text, INTEL_LIMITS.MAX_MESSAGE) || 'Briefing ready.',
    forecastSummary: clamp(advisorReply.forecastSummary, 400),
    confidence: Math.max(0, Math.min(100, Math.round(advisorReply.confidence || 0))),
    recommendedAction: clamp(advisorReply.recommendedAction, 400),
    createdAt: now + 1,
  };
  writeWorkspace(userId, {
    ...data,
    conversations: [...data.conversations, userMsg, advisorMsg],
  });
}

export async function seedSixMonthCaseStudy(userId: string): Promise<void> {
  const now = Date.now();
  const data = readWorkspace(userId);

  const existingByName = new Map<string, string>();
  for (const c of data.competitors) {
    if (c.isDemo) {
      existingByName.set(c.name, c.id);
    }
  }

  const amazonId = existingByName.get('Amazon') || generateId('cmp');
  const flipkartId = existingByName.get('Flipkart') || generateId('cmp');

  const demoCompetitors: CompetitorProfile[] = [
    {
      id: amazonId,
      userId,
      name: 'Amazon',
      website: 'https://www.amazon.in',
      sector: 'E-Commerce & Cloud Infrastructure',
      brandColor: 'amber',
      currentPriceMonthly: 15,
      estimatedArr: '$82.7B Assets',
      hiringVelocity: 'aggressive',
      marketSharePct: 42,
      keyProducts: 'Amazon Prime, AWS, Amazon Fresh',
      summary: 'Global e-commerce leader with unmatched logistics density and Prime ecosystem lock-in.',
      isDemo: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: flipkartId,
      userId,
      name: 'Flipkart',
      website: 'https://www.flipkart.com',
      sector: 'E-Commerce Retail & Value',
      brandColor: 'blue',
      currentPriceMonthly: 12,
      estimatedArr: '₹50,000Cr+ GMV',
      hiringVelocity: 'high',
      marketSharePct: 38,
      keyProducts: 'Flipkart Wholesale, Cleartrip, Shopsy',
      summary: 'Leading Indian e-commerce marketplace specializing in value fashion, appliances, and mobile sales.',
      isDemo: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const missingComps = demoCompetitors.filter((c) => !existingByName.has(c.name));
  const nextCompetitors = [...data.competitors, ...missingComps];

  const hasDemoEvents = data.events.some((e) => e.isDemo);
  const demoEvents: IntelligenceEvent[] = hasDemoEvents
    ? []
    : [
        {
          id: generateId('evt'),
          userId,
          competitorId: amazonId,
          competitorName: 'Amazon',
          category: 'pricing',
          title: 'Amazon expands Prime Same-Day delivery to 50+ Tier-2 cities',
          detail:
            'Real-world case study: Capitalizing on robust $43.4B current asset reserves to tighten delivery logistics and lock in regional Prime subscribers.',
          financialImpact: 'pressure',
          priceSnapshot: 15,
          eventDate: '2026-07-12',
          sourceUrl: '',
          verified: true,
          isDemo: true,
          createdAt: now,
        },
        {
          id: generateId('evt'),
          userId,
          competitorId: flipkartId,
          competitorName: 'Flipkart',
          category: 'feature_launch',
          title: 'Flipkart launches Shopsy hyper-value social commerce push',
          detail:
            'Real-world case study: Expanding zero-commission seller onboarding to capture value-conscious shoppers across Tier-3 and Tier-4 towns.',
          financialImpact: 'neutral',
          priceSnapshot: 12,
          eventDate: '2026-08-04',
          sourceUrl: '',
          verified: true,
          isDemo: true,
          createdAt: now,
        },
        {
          id: generateId('evt'),
          userId,
          competitorId: amazonId,
          competitorName: 'Amazon',
          category: 'financial',
          title: 'Amazon reports total assets reaching $82.7B+ with strong inventory buffer',
          detail:
            'Real-world case study: Inventory reserves scale to $14.03B ahead of festive season demand surges.',
          financialImpact: 'positive',
          priceSnapshot: 15,
          eventDate: '2026-08-20',
          sourceUrl: '',
          verified: true,
          isDemo: true,
          createdAt: now,
        },
        {
          id: generateId('evt'),
          userId,
          competitorId: flipkartId,
          competitorName: 'Flipkart',
          category: 'partnership',
          title: 'Flipkart secures strategic supply chain financing partnerships for sellers',
          detail:
            'Real-world case study: Providing instant working capital credit lines to 25,000+ marketplace merchants.',
          financialImpact: 'high_risk',
          priceSnapshot: 12,
          eventDate: '2026-09-15',
          sourceUrl: '',
          verified: true,
          isDemo: true,
          createdAt: now,
        },
        {
          id: generateId('evt'),
          userId,
          competitorId: amazonId,
          competitorName: 'Amazon',
          category: 'feature_launch',
          title: 'Amazon deploys generative AI product review summaries in India store',
          detail:
            'Real-world case study: Enhancing buyer conversion rates across high-volume electronics and home appliance categories.',
          financialImpact: 'high_risk',
          priceSnapshot: 15,
          eventDate: '2026-10-02',
          sourceUrl: '',
          verified: true,
          isDemo: true,
          createdAt: now,
        },
        {
          id: generateId('evt'),
          userId,
          competitorId: flipkartId,
          competitorName: 'Flipkart',
          category: 'pricing',
          title: 'Flipkart Big Billion Days record 1.4 billion customer visits',
          detail:
            'Real-world case study: Aggressive financing offers on smartphones and large appliances drive record festival GMV.',
          financialImpact: 'pressure',
          priceSnapshot: 10,
          eventDate: '2026-10-18',
          sourceUrl: '',
          verified: true,
          isDemo: true,
          createdAt: now,
        },
        {
          id: generateId('evt'),
          userId,
          competitorId: amazonId,
          competitorName: 'Amazon',
          category: 'hiring',
          title: 'Amazon expands regional fulfillment engineering hub in Bangalore',
          detail:
            'Real-world case study: Hiring 400+ logistics automation and supply chain optimization engineers.',
          financialImpact: 'neutral',
          priceSnapshot: 15,
          eventDate: '2026-11-22',
          sourceUrl: '',
          verified: true,
          isDemo: true,
          createdAt: now,
        },
        {
          id: generateId('evt'),
          userId,
          competitorId: flipkartId,
          competitorName: 'Flipkart',
          category: 'financial',
          title: 'Flipkart accelerates quick-commerce pilot in 5 metropolitan metros',
          detail:
            'Real-world case study: Piloting 15-minute grocery and daily essentials delivery to counter quick-commerce disruption.',
          financialImpact: 'high_risk',
          priceSnapshot: 12,
          eventDate: '2026-12-05',
          sourceUrl: '',
          verified: true,
          isDemo: true,
          createdAt: now,
        },
      ];

  const starterPredictions: StrategicPrediction[] =
    data.predictions.length > 0
      ? data.predictions
      : [
          {
            id: generateId('prd'),
            userId,
            kind: 'forecast',
            title: 'Mid-Market Margin Compression Likely in Q1 2027',
            summary:
              'TaskFlow paired a 31% price cut in July with an AI launch, 18 AI hires, and an ERP channel deal. Expect downward pricing pressure on $30-$40/seat renewals over the next 90 days.',
            confidence: 86,
            severity: 'high',
            horizon: 'Next 90 Days',
            suggestedAction:
              'Introduce an annual value-lock bundle before January renewals rather than discounting list price.',
            evidenceTitles: 'TaskFlow cuts standard tier; TaskFlow signs Cloud ERP partnership',
            createdAt: now,
          },
          {
            id: generateId('prd'),
            userId,
            kind: 'threat',
            title: 'TaskFlow Enterprise Bundling Erodes Standalone Deals',
            summary:
              'Cumulative 6-month moves show a classic land-and-expand sequence: discount entry seat price, add AI triage, then distribute through CFO ERP channels.',
            confidence: 84,
            severity: 'critical',
            horizon: 'Q1–Q2 2027',
            suggestedAction:
              'Ship native ERP billing sync and highlight our 15-minute deployment speed in CFO battlecards.',
            evidenceTitles: 'TaskFlow opens 18 AI roles; TaskFlow launches AI Financial Triage',
            createdAt: now,
          },
          {
            id: generateId('prd'),
            userId,
            kind: 'opportunity',
            title: 'Capture Displaced PlanEdge SMB Accounts',
            summary:
              'PlanEdge raised prices to $44/seat while freezing R&D hiring by 60%, leaving cost-sensitive teams underserved with stagnating product velocity.',
            confidence: 81,
            severity: 'medium',
            horizon: 'Immediate (30–60 Days)',
            suggestedAction:
              'Launch a targeted migration offer for PlanEdge customers facing Q1 renewal hikes.',
            evidenceTitles: 'PlanEdge raises tier to $44/seat; PlanEdge freezes engineering hiring',
            createdAt: now,
          },
          {
            id: generateId('prd'),
            userId,
            kind: 'strength',
            title: '15-Minute Deployment vs. Multi-Week Incumbent Setup',
            summary:
              'Our fast self-serve setup beats WorkSphere and PlanEdge multi-week enterprise rollouts, protecting partner CAC efficiency.',
            confidence: 88,
            severity: 'low',
            horizon: 'Current Advantage',
            suggestedAction: 'Lead every partner demo with live same-day financial dashboard setup.',
            evidenceTitles: 'WorkSphere flat net retention; PlanEdge R&D freeze',
            createdAt: now,
          },
          {
            id: generateId('prd'),
            userId,
            kind: 'weakness',
            title: 'Narrower ERP Channel Coverage Than TaskFlow',
            summary:
              'Without co-sell ERP distribution, direct outbound CAC could rise 12–18% if buyers default to bundled ERP add-ons.',
            confidence: 76,
            severity: 'high',
            horizon: 'Next 6 Months',
            suggestedAction: 'Prioritize 2 mid-market accounting/ERP integrations in Q1.',
            evidenceTitles: 'TaskFlow signs North America Cloud ERP partnership',
            createdAt: now,
          },
        ];

  writeWorkspace(userId, {
    ...data,
    competitors: nextCompetitors,
    events: [...data.events, ...demoEvents],
    predictions: starterPredictions,
  });
}
