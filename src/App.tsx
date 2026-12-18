import { useEffect, useState } from 'react';
import {
  Activity,
  BrainCircuit,
  Building2,
  Compass,
  LayoutDashboard,
  LogOut,
  Mic,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import { AuthGate } from './components/AuthGate';
import { CompetitorsView } from './components/CompetitorsView';
import { DashboardView } from './components/DashboardView';
import { EcommerceCompareView } from './components/EcommerceCompareView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HumanoidAdvisorView } from './components/HumanoidAdvisorView';
import { MemoryTimelineView } from './components/MemoryTimelineView';
import { SettingsView } from './components/SettingsView';
import { SwotForecastView } from './components/SwotForecastView';
import {
  addCompetitor,
  addIntelligenceEvent,
  appendAdvisorConversation,
  ensureWorkspaceProfile,
  getActivePartnerSession,
  getDisplayName,
  removeCompetitor,
  removeIntelligenceEvent,
  replacePredictions,
  seedSixMonthCaseStudy,
  signOutPartner,
  subscribeCompetitors,
  subscribeConversations,
  subscribeEvents,
  subscribePredictions,
  updatePartnerProfile,
} from './services/intelService';
import type {
  AdvisorMessage,
  CompetitorProfile,
  CumulativePattern,
  IntelligenceEvent,
  PartnerUser,
  StrategicPrediction,
  UserWorkspaceProfile,
} from './types/intel';

type ActiveTab = 'overview' | 'ecommerce' | 'advisor' | 'competitors' | 'memory' | 'forecast' | 'settings';

const NAV_ITEMS: Array<{
  id: ActiveTab;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'ecommerce', label: 'Flipkart vs Amazon', icon: ShoppingBag },
  { id: 'advisor', label: 'Aria Voice', icon: Mic },
  { id: 'competitors', label: 'Competitors', icon: TrendingUp },
  { id: 'memory', label: '6-Month Memory', icon: BrainCircuit },
  { id: 'forecast', label: 'SWOT & Forecasts', icon: Compass },
  { id: 'settings', label: 'Partner Profile', icon: Building2 },
];

function CompetitorIQApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<PartnerUser | null>(null);
  const [profile, setProfile] = useState<UserWorkspaceProfile | null>(null);

  const [competitors, setCompetitors] = useState<CompetitorProfile[]>([]);
  const [events, setEvents] = useState<IntelligenceEvent[]>([]);
  const [predictions, setPredictions] = useState<StrategicPrediction[]>([]);
  const [messages, setMessages] = useState<AdvisorMessage[]>([]);

  const [patterns, setPatterns] = useState<CumulativePattern[]>([]);
  const [executiveBrief, setExecutiveBrief] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [runtimeError, setRuntimeError] = useState<string | null>(null);

  useEffect(() => {
    const active = getActivePartnerSession();
    setUser(active);
    setAuthReady(true);
  }, []);

  useEffect(() => {
    if (!authReady || !user) {
      setProfile(null);
      setCompetitors([]);
      setEvents([]);
      setPredictions([]);
      setMessages([]);
      return;
    }

    let cancelled = false;
    ensureWorkspaceProfile(user)
      .then((p) => {
        if (!cancelled) setProfile(p);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setRuntimeError(err instanceof Error ? err.message : 'Unable to load partner profile.');
        }
      });

    const u1 = subscribeCompetitors(
      user.uid,
      setCompetitors,
      (err) => setRuntimeError(err.message),
    );
    const u2 = subscribeEvents(
      user.uid,
      setEvents,
      (err) => setRuntimeError(err.message),
    );
    const u3 = subscribePredictions(
      user.uid,
      setPredictions,
      (err) => setRuntimeError(err.message),
    );
    const u4 = subscribeConversations(
      user.uid,
      setMessages,
      (err) => setRuntimeError(err.message),
    );

    return () => {
      cancelled = true;
      u1();
      u2();
      u3();
      u4();
    };
  }, [authReady, user]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-500">
        Loading CompetitorIQ...
      </div>
    );
  }

  if (!user) {
    return <AuthGate onSignIn={(nextUser) => setUser(nextUser)} />;
  }

  const handleSeedDemo = async () => {
    setSeeding(true);
    setRuntimeError(null);
    try {
      await seedSixMonthCaseStudy(user.uid);
    } catch (err: unknown) {
      setRuntimeError(err instanceof Error ? err.message : 'Failed to load demo case study.');
    } finally {
      setSeeding(false);
    }
  };

  const handleRunCumulativeAnalysis = async () => {
    if (competitors.length === 0 || events.length === 0) return;
    setAnalyzing(true);
    setRuntimeError(null);
    try {
      const res = await fetch('/api/intel/analyze-landscape', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyProfile: profile
            ? {
                companyName: profile.companyName,
                sector: profile.sector,
                coreAdvantage: profile.coreAdvantage,
              }
            : {},
          competitors: competitors.map((c) => ({
            name: c.name,
            sector: c.sector,
            currentPriceMonthly: c.currentPriceMonthly,
            estimatedArr: c.estimatedArr,
            hiringVelocity: c.hiringVelocity,
            marketSharePct: c.marketSharePct,
            summary: c.summary,
          })),
          events: events.map((e) => ({
            competitorName: e.competitorName,
            category: e.category,
            title: e.title,
            detail: e.detail,
            financialImpact: e.financialImpact,
            priceSnapshot: e.priceSnapshot,
            eventDate: e.eventDate,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Cumulative analysis failed.');
      }

      setExecutiveBrief(data.executiveBrief || '');
      setPatterns(data.cumulativePatterns || []);
      await replacePredictions(
        user.uid,
        predictions.map((p) => p.id),
        data.predictions || [],
      );
    } catch (err: unknown) {
      setRuntimeError(err instanceof Error ? err.message : 'Unable to complete cumulative analysis.');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Deep Navy Sidebar (Desktop) */}
      <aside className="hidden lg:flex w-64 bg-slate-900 text-slate-100 flex-col justify-between shrink-0 border-r border-slate-800 sticky top-0 h-screen">
        <div>
          <div className="px-6 py-5 border-b border-slate-800">
            <div className="text-lg font-bold tracking-tight text-white">CompetitorIQ</div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              6-Month Strategic & Financial AI
            </div>
          </div>

          <nav aria-label="Workspace navigation" className="p-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-blue-600 text-white font-semibold'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="bg-slate-800/70 rounded-lg p-3 text-xs">
            <div className="flex items-center justify-between text-slate-300 font-medium">
              <span className="inline-flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-blue-400" />
                <span>Cumulative Bank</span>
              </span>
              <span className="font-mono text-white">{events.length}</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-1 truncate">
              {profile?.companyName || 'Partner Group'}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              signOutPartner();
              setUser(null);
            }}
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs text-slate-300 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
          >
            <span className="truncate">{getDisplayName(user)}</span>
            <LogOut className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Three-Zone Top Bar Contract */}
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 flex items-center justify-between gap-8 sticky top-0 z-30">
          <span className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 lg:hidden">
            CompetitorIQ
          </span>
          <span className="hidden lg:inline text-sm font-semibold text-slate-700 whitespace-nowrap shrink-0">
            {NAV_ITEMS.find((i) => i.id === activeTab)?.label || 'Overview'}
          </span>

          <div className="hidden sm:flex items-center gap-5 text-xs font-medium text-slate-600 overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`whitespace-nowrap shrink-0 cursor-pointer hover:text-slate-900 ${
                activeTab === 'overview' ? 'text-blue-600 font-semibold' : ''
              }`}
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('advisor')}
              className={`whitespace-nowrap shrink-0 cursor-pointer hover:text-slate-900 ${
                activeTab === 'advisor' ? 'text-blue-600 font-semibold' : ''
              }`}
            >
              Aria Voice
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('competitors')}
              className={`whitespace-nowrap shrink-0 cursor-pointer hover:text-slate-900 ${
                activeTab === 'competitors' ? 'text-blue-600 font-semibold' : ''
              }`}
            >
              Competitors
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('memory')}
              className={`whitespace-nowrap shrink-0 cursor-pointer hover:text-slate-900 ${
                activeTab === 'memory' ? 'text-blue-600 font-semibold' : ''
              }`}
            >
              Memory
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('forecast')}
              className={`whitespace-nowrap shrink-0 cursor-pointer hover:text-slate-900 ${
                activeTab === 'forecast' ? 'text-blue-600 font-semibold' : ''
              }`}
            >
              Forecasts
            </button>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('advisor')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Mic className="w-3.5 h-3.5" />
            <span>Talk to Aria</span>
          </button>
        </header>

        {/* Mobile Tab Strip */}
        <div className="lg:hidden bg-white border-b border-slate-200 px-4 py-2 flex items-center gap-2 overflow-x-auto">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 ${
                activeTab === item.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <main className="flex-1 p-4 sm:p-6 max-w-[1400px] w-full mx-auto space-y-5">
          {runtimeError && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-center justify-between gap-4">
              <p className="text-xs sm:text-sm text-red-800 break-words">{runtimeError}</p>
              <button
                type="button"
                onClick={() => setRuntimeError(null)}
                className="text-xs font-semibold text-red-700 hover:underline shrink-0 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {activeTab === 'overview' && (
            <DashboardView
              profile={profile}
              competitors={competitors}
              events={events}
              predictions={predictions}
              onSeedDemo={handleSeedDemo}
              seeding={seeding}
              onNavigate={(tab) => setActiveTab(tab)}
            />
          )}

          {activeTab === 'ecommerce' && <EcommerceCompareView />}

          {activeTab === 'advisor' && (
            <HumanoidAdvisorView
              profile={profile}
              competitors={competitors}
              events={events}
              predictions={predictions}
              messages={messages}
              onSaveTurn={(question, reply) =>
                appendAdvisorConversation(user.uid, question, reply)
              }
            />
          )}

          {activeTab === 'competitors' && (
            <CompetitorsView
              profile={profile}
              competitors={competitors}
              onAddCompetitor={(payload) => addCompetitor(user.uid, payload)}
              onDeleteCompetitor={(id) => removeCompetitor(user.uid, id)}
              onSaveResearchedEvent={async (payload) => {
                await addIntelligenceEvent(user.uid, payload);
              }}
            />
          )}

          {activeTab === 'memory' && (
            <MemoryTimelineView
              competitors={competitors}
              events={events}
              patterns={patterns}
              analyzing={analyzing}
              onRunPatternAnalysis={handleRunCumulativeAnalysis}
              onAddCompetitor={(payload) => addCompetitor(user.uid, payload)}
              onAddEvent={async (payload) => {
                await addIntelligenceEvent(user.uid, payload);
              }}
              onDeleteEvent={(id) => removeIntelligenceEvent(user.uid, id)}
            />
          )}

          {activeTab === 'forecast' && (
            <SwotForecastView
              predictions={predictions}
              executiveBrief={executiveBrief}
              analyzing={analyzing}
              hasData={competitors.length > 0 && events.length > 0}
              onRunAnalysis={handleRunCumulativeAnalysis}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              profile={profile}
              onSaveProfile={async (updates) => {
                await updatePartnerProfile(user.uid, updates);
                setProfile((prev) => (prev ? { ...prev, ...updates } : prev));
              }}
              onSeedDemo={handleSeedDemo}
              seeding={seeding}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <CompetitorIQApp />
    </ErrorBoundary>
  );
}
