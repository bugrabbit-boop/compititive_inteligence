export type BrandColor = 'amber' | 'blue' | 'rose' | 'emerald';
export type HiringVelocity = 'low' | 'moderate' | 'high' | 'aggressive';
export type EventCategory =
  | 'pricing'
  | 'feature_launch'
  | 'hiring'
  | 'messaging'
  | 'partnership'
  | 'financial';
export type FinancialImpact = 'positive' | 'neutral' | 'pressure' | 'high_risk';
export type PredictionKind = 'forecast' | 'threat' | 'opportunity' | 'strength' | 'weakness';
export type SeverityLevel = 'low' | 'medium' | 'high' | 'critical';

export const INTEL_LIMITS = {
  MAX_NAME: 80,
  MAX_WEBSITE: 200,
  MAX_SECTOR: 80,
  MAX_ADVANTAGE: 300,
  MAX_ARR: 60,
  MAX_PRODUCTS: 200,
  MAX_SUMMARY: 500,
  MAX_TITLE: 140,
  MAX_DETAIL: 600,
  MAX_URL: 300,
  MAX_HORIZON: 60,
  MAX_ACTION: 300,
  MAX_EVIDENCE: 300,
  MAX_MESSAGE: 2000,
} as const;

export const EVENT_CATEGORY_LABELS: Record<EventCategory, string> = {
  pricing: 'Pricing Shift',
  feature_launch: 'Feature Launch',
  hiring: 'Hiring Signal',
  messaging: 'Messaging Shift',
  partnership: 'Partnership',
  financial: 'Financial Move',
};

export const FINANCIAL_IMPACT_LABELS: Record<FinancialImpact, string> = {
  positive: 'Favorable for Us',
  neutral: 'Neutral',
  pressure: 'Margin Pressure',
  high_risk: 'Revenue Risk',
};

export interface PartnerUser {
  uid: string;
  email: string;
  displayName: string;
  companyName?: string;
  sector?: string;
}

export interface UserWorkspaceProfile {
  userId: string;
  email: string;
  displayName: string;
  companyName: string;
  sector: string;
  coreAdvantage: string;
  createdAt?: number | null;
  updatedAt?: number | null;
}

export interface CompetitorProfile {
  id: string;
  userId: string;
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
  isDemo: boolean;
  createdAt?: number | null;
  updatedAt?: number | null;
}

export interface IntelligenceEvent {
  id: string;
  userId: string;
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
  isDemo: boolean;
  createdAt?: number | null;
}

export interface StrategicPrediction {
  id: string;
  userId: string;
  kind: PredictionKind;
  title: string;
  summary: string;
  confidence: number;
  severity: SeverityLevel;
  horizon: string;
  suggestedAction: string;
  evidenceTitles: string;
  createdAt?: number | null;
}

export interface AdvisorMessage {
  id: string;
  userId: string;
  role: 'user' | 'advisor';
  text: string;
  forecastSummary: string;
  confidence: number;
  recommendedAction: string;
  createdAt?: number | null;
}

export interface CumulativePattern {
  patternName: string;
  competitorName: string;
  sequenceExplanation: string;
  financialImplication: string;
}

export interface AdvisorTurnResponse {
  spokenReply: string;
  facts: string[];
  cumulativePattern: string;
  financialForecast: string;
  confidence: number;
  recommendedAction: string;
}
