import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Mic,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  EVENT_CATEGORY_LABELS,
  type CompetitorProfile,
  type IntelligenceEvent,
  type StrategicPrediction,
  type UserWorkspaceProfile,
} from '../types/intel';

interface DashboardViewProps {
  profile: UserWorkspaceProfile | null;
  competitors: CompetitorProfile[];
  events: IntelligenceEvent[];
  predictions: StrategicPrediction[];
  onSeedDemo: () => Promise<void>;
  seeding: boolean;
  onNavigate: (view: 'advisor' | 'competitors' | 'memory' | 'forecast') => void;
}

const BRAND_HEX: Record<CompetitorProfile['brandColor'], string> = {
  amber: '#F59E0B',
  blue: '#3B82F6',
  rose: '#EC4899',
  emerald: '#10B981',
};

export function DashboardView({
  profile,
  competitors,
  events,
  predictions,
  onSeedDemo,
  seeding,
  onNavigate,
}: DashboardViewProps) {
  const threatCount = predictions.filter((p) => p.kind === 'threat').length;
  const oppCount = predictions.filter((p) => p.kind === 'opportunity').length;
  const forecastItems = predictions.filter((p) => p.kind === 'forecast');

  // Build 6-month pricing trajectory points per competitor
  const pricingEvents = [...events]
    .filter((e) => e.priceSnapshot > 0)
    .sort((a, b) => a.eventDate.localeCompare(b.eventDate));

  const maxPrice = Math.max(
    60,
    ...competitors.map((c) => c.currentPriceMonthly),
    ...pricingEvents.map((e) => e.priceSnapshot),
  );

  // Market share donut calculation
  const totalShare = competitors.reduce((sum, c) => sum + Math.max(1, c.marketSharePct), 0) || 1;
  let runningAngle = 0;
  const donutSegments = competitors.map((comp) => {
    const share = Math.max(1, comp.marketSharePct) / totalShare;
    const startAngle = runningAngle;
    const endAngle = runningAngle + share * Math.PI * 2;
    runningAngle = endAngle;
    return { comp, share, startAngle, endAngle };
  });

  const polarToCartesian = (cx: number, cy: number, r: number, angle: number) => ({
    x: cx + r * Math.cos(angle - Math.PI / 2),
    y: cy + r * Math.sin(angle - Math.PI / 2),
  });

  const describeArc = (cx: number, cy: number, r: number, start: number, end: number) => {
    const s = polarToCartesian(cx, cy, r, start);
    const e = polarToCartesian(cx, cy, r, end);
    const largeArc = end - start > Math.PI ? 1 : 0;
    return `M ${s.x} ${s.y} A ${r} ${r} 0 ${largeArc} 1 ${e.x} ${e.y}`;
  };

  if (competitors.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 max-w-3xl mx-auto text-center space-y-4">
        <h2 className="text-xl font-bold text-slate-900">
          Initialize Your Cumulative Competitive Intelligence Memory
        </h2>
        <p className="text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
          Start by loading the 6-month cumulative SaaS & FinTech case study (TaskFlow, WorkSphere,
          PlanEdge across July–December 2026) or add your own real competitors to run live web
          research and talk with Aria.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => void onSeedDemo()}
            disabled={seeding}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-50 transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>{seeding ? 'Loading 6-Month Memory...' : 'Load 6-Month Case Study'}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('competitors')}
            className="px-5 py-2.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            Add Custom Competitor
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Hero Briefing Strip */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-blue-600">
            Partner Intelligence Workspace · {profile?.companyName || 'Partner Group'}
          </div>
          <h2 className="text-lg font-bold text-slate-900 mt-0.5 truncate">
            {forecastItems[0]?.title || '6-Month Competitive & Financial Trajectory'}
          </h2>
          <p className="text-xs text-slate-600 mt-1 max-w-3xl leading-relaxed">
            {forecastItems[0]?.summary ||
              'Tracking cumulative pricing moves, product launches, hiring velocity, and sector signals across tracked competitors.'}
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('advisor')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Mic className="w-3.5 h-3.5 text-blue-400" />
            <span>Talk to Aria</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('forecast')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>SWOT & Forecasts</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Tracked Competitors</span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-slate-900">
            {competitors.length}
          </div>
          <div className="mt-1 text-xs text-slate-500">{profile?.sector || 'Target Sector'}</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>6-Month Memory Signals</span>
            <Activity className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-slate-900">{events.length}</div>
          <div className="mt-1 text-xs text-slate-500">Cumulative historical events</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Financial & Threat Alerts</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-slate-900">{threatCount}</div>
          <div className="mt-1 text-xs text-slate-500">Evidence-backed risk vectors</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Sector Opportunities</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-slate-900">{oppCount}</div>
          <div className="mt-1 text-xs text-slate-500">Actionable partner openings</div>
        </div>
      </div>

      {/* Analytics Row 1: Market Momentum Bars + Pricing Trajectory Line Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Competitor Market & Pricing Bars */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Competitor Seat Pricing vs. Market Share
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Current monthly price per seat and estimated sector share
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('competitors')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
            >
              Details
            </button>
          </div>

          <div className="h-52 flex items-end justify-around gap-4 pt-6 pb-2 border-b border-slate-100">
            {competitors.map((comp) => {
              const heightPct = Math.max(18, Math.round((comp.currentPriceMonthly / maxPrice) * 100));
              const color = BRAND_HEX[comp.brandColor] || '#3B82F6';
              return (
                <div key={comp.id} className="flex-1 max-w-[110px] flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-xs font-mono font-semibold text-slate-700">
                    ${comp.currentPriceMonthly}
                  </span>
                  <div
                    className="w-full rounded-t-lg transition-all duration-300"
                    style={{ height: `${heightPct}%`, backgroundColor: color, opacity: 0.88 }}
                  />
                </div>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-around gap-3">
            {competitors.map((comp) => (
              <div key={comp.id} className="text-center">
                <div className="text-xs font-semibold text-slate-900">{comp.name}</div>
                <div className="text-[11px] text-slate-500 font-mono">
                  {comp.marketSharePct}% share · {comp.hiringVelocity} hiring
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Pricing & Event Trajectory */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                6-Month Price Snapshot Trajectory
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Historical pricing moves logged in cumulative memory
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('memory')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
            >
              Timeline
            </button>
          </div>

          <div className="h-52 w-full">
            {pricingEvents.length < 2 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-lg">
                Log at least two priced events across months to render trajectory curves.
              </div>
            ) : (
              <svg viewBox="0 0 420 180" className="w-full h-full overflow-visible">
                {[0, 0.25, 0.5, 0.75, 1].map((step) => {
                  const y = 150 - step * 125;
                  const val = Math.round(step * maxPrice);
                  return (
                    <g key={step}>
                      <line x1="36" y1={y} x2="405" y2={y} stroke="#E2E8F0" strokeWidth="1" />
                      <text x="4" y={y + 4} fontSize="10" fill="#64748B" className="font-mono">
                        ${val}
                      </text>
                    </g>
                  );
                })}

                {competitors.map((comp) => {
                  const compPts = pricingEvents.filter((e) => e.competitorId === comp.id);
                  if (compPts.length === 0) return null;
                  const points = compPts.map((pt) => {
                    const globalIdx = pricingEvents.indexOf(pt);
                    const x =
                      46 +
                      (globalIdx / Math.max(1, pricingEvents.length - 1)) * 348;
                    const y = 150 - (pt.priceSnapshot / maxPrice) * 125;
                    return { x, y, pt };
                  });
                  const pathD = points
                    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
                    .join(' ');
                  const stroke = BRAND_HEX[comp.brandColor] || '#3B82F6';

                  return (
                    <g key={comp.id}>
                      {points.length > 1 && (
                        <path
                          d={pathD}
                          fill="none"
                          stroke={stroke}
                          strokeWidth="2.5"
                          strokeLinecap="round"
                        />
                      )}
                      {points.map((p) => (
                        <g key={p.pt.id}>
                          <circle cx={p.x} cy={p.y} r="4.5" fill="#FFFFFF" stroke={stroke} strokeWidth="2.5" />
                          <title>{`${comp.name}: $${p.pt.priceSnapshot} (${p.pt.eventDate})`}</title>
                        </g>
                      ))}
                    </g>
                  );
                })}
              </svg>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-600">
            {competitors.map((c) => (
              <span key={c.id} className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-xs inline-block"
                  style={{ backgroundColor: BRAND_HEX[c.brandColor] }}
                />
                <span>{c.name}</span>
              </span>
            ))}
          </div>
        </section>
      </div>

      {/* Analytics Row 2: Share of Sector Donut + Recent Intelligence Signals */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-900">Share of Sector Mindshare</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Estimated relative presence across tracked rivals
          </p>

          <div className="mt-5 flex flex-col sm:flex-row items-center gap-6">
            <svg viewBox="0 0 160 160" className="w-40 h-40 shrink-0">
              {donutSegments.map(({ comp, startAngle, endAngle }) => (
                <path
                  key={comp.id}
                  d={describeArc(80, 80, 56, startAngle, endAngle - 0.03)}
                  fill="none"
                  stroke={BRAND_HEX[comp.brandColor]}
                  strokeWidth="22"
                />
              ))}
              <text x="80" y="76" textAnchor="middle" fontSize="18" fontWeight="700" fill="#0F172A" className="font-mono">
                {competitors.length}
              </text>
              <text x="80" y="93" textAnchor="middle" fontSize="10" fill="#64748B">
                Rivals
              </text>
            </svg>

            <div className="flex-1 w-full space-y-2.5">
              {donutSegments.map(({ comp }) => (
                <div key={comp.id} className="flex items-center justify-between text-xs border-b border-slate-100 pb-2 last:border-none">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: BRAND_HEX[comp.brandColor] }}
                    />
                    <span className="font-semibold text-slate-800 truncate">{comp.name}</span>
                  </div>
                  <span className="font-mono text-slate-600 shrink-0">
                    {comp.marketSharePct}% · {comp.estimatedArr}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Recent Cumulative Signals</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Latest moves stored across the 6-month intelligence bank
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('memory')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
            >
              View All ({events.length})
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {events.slice(0, 5).map((evt) => (
              <div key={evt.id} className="py-3 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 truncate">{evt.title}</div>
                  <div className="mt-1 text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
                    <span className="font-medium text-slate-700">{evt.competitorName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{EVENT_CATEGORY_LABELS[evt.category]}</span>
                    {evt.isDemo && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Demo data</span>
                      </>
                    )}
                  </div>
                </div>
                <span className="text-xs font-mono text-slate-400 shrink-0">{evt.eventDate}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
