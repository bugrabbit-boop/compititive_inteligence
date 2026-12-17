import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  INTEL_LIMITS,
  type AdvisorMessage,
  type BrandColor,
  type CompetitorProfile,
  type EventCategory,
  type FinancialImpact,
  type HiringVelocity,
  type IntelligenceEvent,
  type PredictionKind,
  type SeverityLevel,
  type StrategicPrediction,
  type UserWorkspaceProfile,
} from '../types/intel';

function clamp(value: string, max: number): string {
  return value.trim().slice(0, max);
}

function generateId(prefix: string): string {
  const bytes = new Uint8Array(10);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}_${hex}`;
}

export function getDisplayName(user: User): string {
  return clamp(user.displayName || user.email?.split('@')[0] || 'Partner', INTEL_LIMITS.MAX_NAME) || 'Partner';
}

export async function ensureWorkspaceProfile(user: User): Promise<UserWorkspaceProfile> {
  const path = `users/${user.uid}/private/profile`;
  const ref = doc(db, 'users', user.uid, 'private', 'profile');
  const displayName = getDisplayName(user);
  const email = (user.email || 'partner@example.com').slice(0, 254);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const payload = {
        userId: user.uid,
        email,
        displayName,
        companyName: 'TechNova Partner Group',
        sector: 'B2B SaaS & FinTech Workflow',
        coreAdvantage: 'Fast 15-minute onboarding, transparent pricing, and cumulative AI strategy.',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(ref, payload);
      return {
        userId: user.uid,
        email,
        displayName,
        companyName: payload.companyName,
        sector: payload.sector,
        coreAdvantage: payload.coreAdvantage,
      };
    }

    const existingData = snap.data() as Partial<UserWorkspaceProfile>;
    const companyName =
      typeof existingData.companyName === 'string' && existingData.companyName.trim().length > 0
        ? clamp(existingData.companyName, INTEL_LIMITS.MAX_NAME)
        : 'TechNova Partner Group';
    const sector =
      typeof existingData.sector === 'string' && existingData.sector.trim().length > 0
        ? clamp(existingData.sector, INTEL_LIMITS.MAX_SECTOR)
        : 'B2B SaaS & FinTech Workflow';
    const coreAdvantage =
      typeof existingData.coreAdvantage === 'string'
        ? clamp(existingData.coreAdvantage, INTEL_LIMITS.MAX_ADVANTAGE)
        : 'Fast 15-minute onboarding, transparent pricing, and cumulative AI strategy.';

    await updateDoc(ref, {
      email,
      displayName,
      companyName,
      sector,
      coreAdvantage,
      updatedAt: serverTimestamp(),
    });

    return {
      userId: user.uid,
      email,
      displayName,
      companyName,
      sector,
      coreAdvantage,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updatePartnerProfile(
  userId: string,
  updates: { companyName: string; sector: string; coreAdvantage: string },
): Promise<void> {
  const path = `users/${userId}/private/profile`;
  try {
    await updateDoc(doc(db, 'users', userId, 'private', 'profile'), {
      companyName: clamp(updates.companyName, INTEL_LIMITS.MAX_NAME) || 'Partner Company',
      sector: clamp(updates.sector, INTEL_LIMITS.MAX_SECTOR) || 'Technology',
      coreAdvantage: clamp(updates.coreAdvantage, INTEL_LIMITS.MAX_ADVANTAGE),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeCompetitors(
  userId: string,
  onData: (items: CompetitorProfile[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = `users/${userId}/competitors`;
  const q = query(
    collection(db, 'users', userId, 'competitors'),
    where('userId', '==', userId),
    limit(20),
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<CompetitorProfile, 'id'>),
      }));
      items.sort((a, b) => a.name.localeCompare(b.name));
      onData(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (e) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    },
  );
}

export function subscribeEvents(
  userId: string,
  onData: (items: IntelligenceEvent[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = `users/${userId}/events`;
  const q = query(
    collection(db, 'users', userId, 'events'),
    where('userId', '==', userId),
    limit(80),
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<IntelligenceEvent, 'id'>),
      }));
      items.sort((a, b) => b.eventDate.localeCompare(a.eventDate));
      onData(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (e) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    },
  );
}

export function subscribePredictions(
  userId: string,
  onData: (items: StrategicPrediction[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = `users/${userId}/predictions`;
  const q = query(
    collection(db, 'users', userId, 'predictions'),
    where('userId', '==', userId),
    limit(40),
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<StrategicPrediction, 'id'>),
      }));
      items.sort((a, b) => b.confidence - a.confidence);
      onData(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (e) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    },
  );
}

export function subscribeConversations(
  userId: string,
  onData: (items: AdvisorMessage[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = `users/${userId}/conversations`;
  const q = query(
    collection(db, 'users', userId, 'conversations'),
    where('userId', '==', userId),
    limit(40),
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<AdvisorMessage, 'id'>),
      }));
      items.sort((a, b) => {
        const at = a.createdAt?.toMillis?.() ?? 0;
        const bt = b.createdAt?.toMillis?.() ?? 0;
        return at - bt;
      });
      onData(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (e) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    },
  );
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
  const path = `users/${userId}/competitors/${competitorId}`;
  try {
    await setDoc(doc(db, 'users', userId, 'competitors', competitorId), {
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
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return competitorId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeCompetitor(userId: string, competitorId: string): Promise<void> {
  const path = `users/${userId}/competitors/${competitorId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'competitors', competitorId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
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
  const path = `users/${userId}/events/${eventId}`;
  try {
    await setDoc(doc(db, 'users', userId, 'events', eventId), {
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
      createdAt: serverTimestamp(),
    });
    return eventId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeIntelligenceEvent(userId: string, eventId: string): Promise<void> {
  const path = `users/${userId}/events/${eventId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'events', eventId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function replacePredictions(
  userId: string,
  existingIds: string[],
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
  const batch = writeBatch(db);
  for (const oldId of existingIds) {
    batch.delete(doc(db, 'users', userId, 'predictions', oldId));
  }
  for (const item of nextPredictions.slice(0, 16)) {
    const pid = generateId('prd');
    batch.set(doc(db, 'users', userId, 'predictions', pid), {
      userId,
      kind: item.kind,
      title: clamp(item.title, INTEL_LIMITS.MAX_TITLE) || 'Strategic Finding',
      summary: clamp(item.summary, INTEL_LIMITS.MAX_DETAIL),
      confidence: Math.max(0, Math.min(100, Math.round(item.confidence || 0))),
      severity: item.severity,
      horizon: clamp(item.horizon, INTEL_LIMITS.MAX_HORIZON),
      suggestedAction: clamp(item.suggestedAction, INTEL_LIMITS.MAX_ACTION),
      evidenceTitles: clamp(item.evidenceTitles, INTEL_LIMITS.MAX_EVIDENCE),
      createdAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${userId}/predictions`);
  }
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
  const batch = writeBatch(db);
  const uId = generateId('msg');
  const aId = generateId('msg');

  batch.set(doc(db, 'users', userId, 'conversations', uId), {
    userId,
    role: 'user',
    text: clamp(userQuestion, INTEL_LIMITS.MAX_MESSAGE) || 'Question',
    forecastSummary: '',
    confidence: 100,
    recommendedAction: '',
    createdAt: serverTimestamp(),
  });

  batch.set(doc(db, 'users', userId, 'conversations', aId), {
    userId,
    role: 'advisor',
    text: clamp(advisorReply.text, INTEL_LIMITS.MAX_MESSAGE) || 'Briefing ready.',
    forecastSummary: clamp(advisorReply.forecastSummary, 400),
    confidence: Math.max(0, Math.min(100, Math.round(advisorReply.confidence || 0))),
    recommendedAction: clamp(advisorReply.recommendedAction, 400),
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${userId}/conversations`);
  }
}

export async function seedSixMonthCaseStudy(userId: string): Promise<void> {
  const existingCompsSnap = await getDocs(
    query(
      collection(db, 'users', userId, 'competitors'),
      where('userId', '==', userId),
      where('isDemo', '==', true),
      limit(10),
    ),
  );

  const existingByName = new Map<string, string>();
  for (const docSnap of existingCompsSnap.docs) {
    const data = docSnap.data() as { name?: string };
    if (data.name) {
      existingByName.set(data.name, docSnap.id);
    }
  }

  const taskFlowId = existingByName.get('TaskFlow') || generateId('cmp');
  const workSphereId = existingByName.get('WorkSphere') || generateId('cmp');
  const planEdgeId = existingByName.get('PlanEdge') || generateId('cmp');

  const competitors = [
    {
      id: taskFlowId,
      name: 'TaskFlow',
      website: 'https://taskflow.example.com',
      sector: 'Enterprise Workflow & FinOps',
      brandColor: 'amber' as BrandColor,
      currentPriceMonthly: 29,
      estimatedArr: '$68M ARR (+34% YoY)',
      hiringVelocity: 'aggressive' as HiringVelocity,
      marketSharePct: 38,
      keyProducts: 'TaskFlow Core, AI Copilot, Enterprise Vault',
      summary: 'Aggressive mid-market price cutter shifting into AI-driven enterprise automation.',
    },
    {
      id: workSphereId,
      name: 'WorkSphere',
      website: 'https://worksphere.example.com',
      sector: 'Enterprise Workflow & FinOps',
      brandColor: 'blue' as BrandColor,
      currentPriceMonthly: 39,
      estimatedArr: '$54M ARR (+18% YoY)',
      hiringVelocity: 'moderate' as HiringVelocity,
      marketSharePct: 34,
      keyProducts: 'WorkSphere Suite, Analytics Studio',
      summary: 'Incumbent enterprise suite defending margin via bundled compliance add-ons.',
    },
    {
      id: planEdgeId,
      name: 'PlanEdge',
      website: 'https://planedge.example.com',
      sector: 'Enterprise Workflow & FinOps',
      brandColor: 'rose' as BrandColor,
      currentPriceMonthly: 44,
      estimatedArr: '$29M ARR (+11% YoY)',
      hiringVelocity: 'low' as HiringVelocity,
      marketSharePct: 28,
      keyProducts: 'PlanEdge Pro, Legacy Connector',
      summary: 'High-priced legacy vendor facing seat compression in SMB accounts.',
    },
  ];

  // Step 1: Commit competitors first so parent documents exist before events reference them
  const missingComps = competitors.filter((c) => !existingByName.has(c.name));
  if (missingComps.length > 0) {
    const compBatch = writeBatch(db);
    for (const comp of missingComps) {
      const { id: compId, ...compData } = comp;
      compBatch.set(doc(db, 'users', userId, 'competitors', compId), {
        userId,
        ...compData,
        isDemo: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    try {
      await compBatch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${userId}/competitors`);
    }
  }

  // Step 2: Commit 6-month cumulative events if not already present
  const existingEventsSnap = await getDocs(
    query(
      collection(db, 'users', userId, 'events'),
      where('userId', '==', userId),
      where('isDemo', '==', true),
      limit(1),
    ),
  );

  if (existingEventsSnap.empty) {
    const events: Array<{
      competitorId: string;
      competitorName: string;
      category: EventCategory;
      title: string;
      detail: string;
      financialImpact: FinancialImpact;
      priceSnapshot: number;
      eventDate: string;
    }> = [
      {
        competitorId: taskFlowId,
        competitorName: 'TaskFlow',
        category: 'pricing',
        title: 'TaskFlow cuts standard tier from $42 to $29/seat',
        detail: 'Demo data: Undercut mid-market pricing by 31% to accelerate net-new logo velocity ahead of Q4 renewals.',
        financialImpact: 'pressure',
        priceSnapshot: 29,
        eventDate: '2026-07-14',
      },
      {
        competitorId: workSphereId,
        competitorName: 'WorkSphere',
        category: 'financial',
        title: 'WorkSphere reports 18% ARR growth with flat net retention',
        detail: 'Demo data: Gross margin held at 78%, but expansion revenue slowed in sub-200 seat accounts.',
        financialImpact: 'neutral',
        priceSnapshot: 39,
        eventDate: '2026-08-05',
      },
      {
        competitorId: taskFlowId,
        competitorName: 'TaskFlow',
        category: 'feature_launch',
        title: 'TaskFlow launches AI Financial Triage Automation',
        detail: 'Demo data: Automated status forecasting and budget variance alerts bundled into paid tiers.',
        financialImpact: 'high_risk',
        priceSnapshot: 29,
        eventDate: '2026-08-22',
      },
      {
        competitorId: planEdgeId,
        competitorName: 'PlanEdge',
        category: 'pricing',
        title: 'PlanEdge raises enterprise compliance tier to $44/seat',
        detail: 'Demo data: Passed infrastructure costs to enterprise renewals, triggering visible buyer pushback.',
        financialImpact: 'positive',
        priceSnapshot: 44,
        eventDate: '2026-09-10',
      },
      {
        competitorId: taskFlowId,
        competitorName: 'TaskFlow',
        category: 'hiring',
        title: 'TaskFlow opens 18 senior Applied AI & FinTech engineer roles',
        detail: 'Demo data: Job listings emphasize real-time margin prediction and ERP connectors.',
        financialImpact: 'high_risk',
        priceSnapshot: 29,
        eventDate: '2026-10-03',
      },
      {
        competitorId: workSphereId,
        competitorName: 'WorkSphere',
        category: 'messaging',
        title: 'WorkSphere shifts homepage messaging to "Audit-Ready Governance"',
        detail: 'Demo data: Pivoted away from speed claims toward regulated finance and healthcare buyers.',
        financialImpact: 'neutral',
        priceSnapshot: 39,
        eventDate: '2026-10-28',
      },
      {
        competitorId: taskFlowId,
        competitorName: 'TaskFlow',
        category: 'partnership',
        title: 'TaskFlow signs North America Cloud ERP distribution partnership',
        detail: 'Demo data: Co-selling agreement unlocks 1,400 mid-market CFO buyers with bundled billing.',
        financialImpact: 'high_risk',
        priceSnapshot: 32,
        eventDate: '2026-11-18',
      },
      {
        competitorId: planEdgeId,
        competitorName: 'PlanEdge',
        category: 'hiring',
        title: 'PlanEdge freezes product engineering hiring for Q4',
        detail: 'Demo data: Public career page reduced open R&D roles by 60%, signaling margin defense mode.',
        financialImpact: 'positive',
        priceSnapshot: 44,
        eventDate: '2026-12-04',
      },
    ];

    const evtBatch = writeBatch(db);
    for (const evt of events) {
      evtBatch.set(doc(db, 'users', userId, 'events', generateId('evt')), {
        userId,
        ...evt,
        sourceUrl: '',
        verified: true,
        isDemo: true,
        createdAt: serverTimestamp(),
      });
    }
    try {
      await evtBatch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${userId}/events`);
    }
  }

  // Step 3: Commit starter SWOT & financial predictions if none exist yet
  const existingPredsSnap = await getDocs(
    query(collection(db, 'users', userId, 'predictions'), where('userId', '==', userId), limit(1)),
  );

  if (existingPredsSnap.empty) {
    const starterPredictions: Array<{
      kind: PredictionKind;
      title: string;
      summary: string;
      confidence: number;
      severity: SeverityLevel;
      horizon: string;
      suggestedAction: string;
      evidenceTitles: string;
    }> = [
      {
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
      },
      {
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
      },
      {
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
      },
      {
        kind: 'strength',
        title: '15-Minute Deployment vs. Multi-Week Incumbent Setup',
        summary:
          'Our fast self-serve setup beats WorkSphere and PlanEdge multi-week enterprise rollouts, protecting partner CAC efficiency.',
        confidence: 88,
        severity: 'low',
        horizon: 'Current Advantage',
        suggestedAction: 'Lead every partner demo with live same-day financial dashboard setup.',
        evidenceTitles: 'WorkSphere flat net retention; PlanEdge R&D freeze',
      },
      {
        kind: 'weakness',
        title: 'Narrower ERP Channel Coverage Than TaskFlow',
        summary:
          'Without co-sell ERP distribution, direct outbound CAC could rise 12–18% if buyers default to bundled ERP add-ons.',
        confidence: 76,
        severity: 'high',
        horizon: 'Next 6 Months',
        suggestedAction: 'Prioritize 2 mid-market accounting/ERP integrations in Q1.',
        evidenceTitles: 'TaskFlow signs North America Cloud ERP partnership',
      },
    ];

    const predBatch = writeBatch(db);
    for (const pred of starterPredictions) {
      predBatch.set(doc(db, 'users', userId, 'predictions', generateId('prd')), {
        userId,
        ...pred,
        createdAt: serverTimestamp(),
      });
    }
    try {
      await predBatch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${userId}/predictions`);
    }
  }
}
