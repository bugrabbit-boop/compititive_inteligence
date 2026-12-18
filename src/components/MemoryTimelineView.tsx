import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  BrainCircuit,
  ExternalLink,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  DEMO_COMPANY_NAMES,
  PRODUCT_BASED_COMPANIES,
} from '../data/productCompanies';
import {
  EVENT_CATEGORY_LABELS,
  FINANCIAL_IMPACT_LABELS,
  type BrandColor,
  type CompetitorProfile,
  type CumulativePattern,
  type EventCategory,
  type FinancialImpact,
  type HiringVelocity,
  type IntelligenceEvent,
} from '../types/intel';

interface MemoryTimelineViewProps {
  competitors: CompetitorProfile[];
  events: IntelligenceEvent[];
  patterns: CumulativePattern[];
  analyzing: boolean;
  onRunPatternAnalysis: () => Promise<void>;
  onAddCompetitor: (payload: {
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
  }) => Promise<string>;
  onAddEvent: (payload: {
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
  }) => Promise<void>;
  onDeleteEvent: (id: string) => Promise<void>;
}

export function MemoryTimelineView({
  competitors,
  events,
  patterns,
  analyzing,
  onRunPatternAnalysis,
  onAddCompetitor,
  onAddEvent,
  onDeleteEvent,
}: MemoryTimelineViewProps) {
  const [search, setSearch] = useState('');
  const [selectedCompetitor, setSelectedCompetitor] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState<'all' | EventCategory>('all');
  const [showLogModal, setShowLogModal] = useState(false);

  const [hindsightData, setHindsightData] = useState<{
    banksCount: number;
    totalMemories: number;
    auditLogs: Array<{ action: 'RETAIN' | 'RECALL'; competitorName?: string; summary: string; timestamp: number }>;
  } | null>(null);

  useEffect(() => {
    fetch('/api/hindsight/audit-logs')
      .then((res) => res.json())
      .then((data) => {
        if (data.ok) setHindsightData(data);
      })
      .catch(() => {});
  }, [events]);

  const [compId, setCompId] = useState('');
  const [category, setCategory] = useState<EventCategory>('pricing');
  const [title, setTitle] = useState('');
  const [detail, setDetail] = useState('');
  const [impact, setImpact] = useState<FinancialImpact>('pressure');
  const [priceSnapshot, setPriceSnapshot] = useState('29');
  const [eventDate, setEventDate] = useState(new Date().toISOString().slice(0, 10));
  const [sourceUrl, setSourceUrl] = useState('');
  const [saving, setSaving] = useState(false);

  const realWorldTracked = useMemo(
    () =>
      competitors.filter(
        (c) => !c.isDemo && !DEMO_COMPANY_NAMES.has(c.name.trim().toLowerCase()),
      ),
    [competitors],
  );

  const defaultCompanySelection =
    realWorldTracked[0]?.id || `preset:${PRODUCT_BASED_COMPANIES[0].slug}`;
  const selectedCompanyValue = compId || defaultCompanySelection;

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((e) => {
      if (selectedCompetitor !== 'all' && e.competitorId !== selectedCompetitor) return false;
      if (selectedCategory !== 'all' && e.category !== selectedCategory) return false;
      if (q) {
        const hay = `${e.title} ${e.detail} ${e.competitorName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [events, search, selectedCompetitor, selectedCategory]);

  const handleLogSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const trackedMatch = realWorldTracked.find((c) => c.id === selectedCompanyValue);
    const presetMatch = !trackedMatch
      ? PRODUCT_BASED_COMPANIES.find((p) => `preset:${p.slug}` === selectedCompanyValue) ||
        PRODUCT_BASED_COMPANIES[0]
      : null;

    setSaving(true);
    try {
      let resolvedId = trackedMatch?.id;
      let resolvedName = trackedMatch?.name || presetMatch?.name || 'Zoho';
      let resolvedPrice =
        trackedMatch?.currentPriceMonthly ?? presetMatch?.currentPriceMonthly ?? 0;

      if (!resolvedId && presetMatch) {
        const existingReal = competitors.find(
          (c) => c.name.toLowerCase() === presetMatch.name.toLowerCase(),
        );
        if (existingReal) {
          resolvedId = existingReal.id;
          resolvedName = existingReal.name;
          resolvedPrice = existingReal.currentPriceMonthly;
        } else {
          resolvedId = await onAddCompetitor({
            name: presetMatch.name,
            website: presetMatch.website,
            sector: presetMatch.sector,
            brandColor: presetMatch.brandColor,
            currentPriceMonthly: presetMatch.currentPriceMonthly,
            estimatedArr: presetMatch.estimatedArr,
            hiringVelocity: presetMatch.hiringVelocity,
            marketSharePct: presetMatch.marketSharePct,
            keyProducts: presetMatch.keyProducts,
            summary: presetMatch.summary,
          });
          setCompId(resolvedId);
        }
      }

      if (!resolvedId) return;

      await onAddEvent({
        competitorId: resolvedId,
        competitorName: resolvedName,
        category,
        title: title.trim(),
        detail: detail.trim(),
        financialImpact: impact,
        priceSnapshot: Number(priceSnapshot) || resolvedPrice,
        eventDate,
        sourceUrl: sourceUrl.trim(),
        verified: Boolean(sourceUrl.trim()),
      });
      setTitle('');
      setDetail('');
      setSourceUrl('');
      setShowLogModal(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            6-Month Cumulative Intelligence Memory
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Long-horizon timeline connecting pricing shifts, launches, hiring, and financial moves
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowLogModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log Signal</span>
          </button>
          <button
            type="button"
            onClick={() => void onRunPatternAnalysis()}
            disabled={analyzing || events.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
          >
            {analyzing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <BrainCircuit className="w-3.5 h-3.5" />
            )}
            <span>{analyzing ? 'Detecting Patterns...' : 'Detect 6-Month Patterns'}</span>
          </button>
        </div>
      </div>

      {/* Hindsight Connected Bank & Live Audit Proof */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <h3 className="text-sm font-bold text-slate-900">Hindsight Connected Memory Bank</h3>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Persistent storage supporting server restart tests, Retain, and Recall operations
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs font-mono">
            <span className="px-2.5 py-1 rounded bg-slate-100 text-slate-700">
              Banks: {hindsightData?.banksCount ?? 0}
            </span>
            <span className="px-2.5 py-1 rounded bg-blue-50 text-blue-700 font-semibold">
              Retained Memories: {hindsightData?.totalMemories ?? events.length}
            </span>
          </div>
        </div>

        <div className="border border-slate-200 rounded-lg bg-slate-900 text-slate-100 p-4 font-mono text-xs space-y-2 max-h-48 overflow-y-auto">
          <div className="text-slate-400 text-[11px] uppercase tracking-wider pb-1 border-b border-slate-800">
            Live Hindsight Retain & Recall Audit Log (Proof for Video / Demo)
          </div>
          {hindsightData?.auditLogs && hindsightData.auditLogs.length > 0 ? (
            hindsightData.auditLogs.map((log, idx) => (
              <div key={idx} className="flex items-center justify-between gap-4 py-1 border-b border-slate-800/60 last:border-none">
                <div className="flex items-center gap-2 truncate">
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      log.action === 'RETAIN' ? 'bg-emerald-950 text-emerald-400' : 'bg-blue-950 text-blue-400'
                    }`}
                  >
                    {log.action}
                  </span>
                  <span className="text-slate-300 truncate">{log.summary}</span>
                </div>
                <span className="text-slate-500 shrink-0 text-[11px]">
                  {new Date(log.timestamp).toLocaleTimeString()}
                </span>
              </div>
            ))
          ) : (
            <div className="text-slate-500 py-2">
              No Hindsight audit events recorded yet. Log a signal or run analysis to trigger Retain / Recall.
            </div>
          )}
        </div>
      </section>

      {/* Detected Multi-Month Causal Patterns (Dark Memory Studio Card inspired by Screenshot 4) */}
      <section className="bg-slate-900 text-slate-100 rounded-xl p-6 border border-slate-800">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="text-sm font-semibold text-white">
              Cumulative Multi-Month Pattern Graph
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Causal chains detected across pricing, hiring, launches, and channel partnerships
            </p>
          </div>
          <span className="text-xs font-mono text-amber-400">{events.length} memories indexed</span>
        </div>

        {patterns.length === 0 ? (
          <div className="p-5 rounded-lg border border-slate-800 bg-slate-950/60 text-xs text-slate-400">
            Click <strong className="text-slate-200">Detect 6-Month Patterns</strong> above to
            synthesize multi-month causal sequences and update financial forecasts + SWOT.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {patterns.map((p, idx) => (
              <div
                key={idx}
                className="p-4 rounded-lg border border-slate-800 bg-slate-950/70 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-amber-300">{p.patternName}</span>
                  <span className="text-xs font-mono text-slate-400">{p.competitorName}</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{p.sequenceExplanation}</p>
                <div className="pt-2 border-t border-slate-800 text-xs text-blue-300">
                  Financial implication: {p.financialImplication}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search historical moves..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by competitor"
            value={selectedCompetitor}
            onChange={(e) => setSelectedCompetitor(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
          >
            <option value="all">All Competitors</option>
            {competitors.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by category"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value as 'all' | EventCategory)}
            className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
          >
            <option value="all">All Signal Types</option>
            {(Object.keys(EVENT_CATEGORY_LABELS) as EventCategory[]).map((cat) => (
              <option key={cat} value={cat}>
                {EVENT_CATEGORY_LABELS[cat]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Chronological Feed */}
      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        {filteredEvents.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No intelligence signals match your current filters.
          </div>
        ) : (
          filteredEvents.map((evt) => (
            <div key={evt.id} className="p-5 flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
                  <span className="font-mono font-semibold text-slate-700">{evt.eventDate}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-slate-900">{evt.competitorName}</span>
                  <span aria-hidden="true">·</span>
                  <span>{EVENT_CATEGORY_LABELS[evt.category]}</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      evt.financialImpact === 'high_risk'
                        ? 'text-red-700 font-semibold'
                        : evt.financialImpact === 'pressure'
                          ? 'text-amber-700 font-semibold'
                          : evt.financialImpact === 'positive'
                            ? 'text-emerald-700 font-semibold'
                            : 'text-slate-500'
                    }
                  >
                    {FINANCIAL_IMPACT_LABELS[evt.financialImpact]}
                  </span>
                  {evt.isDemo && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Demo data</span>
                    </>
                  )}
                </div>

                <h4 className="text-sm font-semibold text-slate-900">{evt.title}</h4>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">{evt.detail}</p>

                {evt.sourceUrl && (
                  <a
                    href={evt.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-xs text-blue-600 hover:underline"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>Verified Source</span>
                  </a>
                )}
              </div>

              <button
                type="button"
                onClick={() => void onDeleteEvent(evt.id)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors shrink-0 cursor-pointer"
                aria-label="Delete event"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </div>

      {/* Log Event Modal */}
      {showLogModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">Log Competitor Signal</h3>
              <button
                type="button"
                onClick={() => setShowLogModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleLogSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Competitor
                  </label>
                  <select
                    value={selectedCompanyValue}
                    onChange={(e) => setCompId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {realWorldTracked.length > 0 && (
                      <optgroup label="Your Tracked Real-World Companies">
                        {realWorldTracked.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    <optgroup label="Real-World Product Companies">
                      {PRODUCT_BASED_COMPANIES.filter(
                        (preset) =>
                          !realWorldTracked.some(
                            (c) => c.name.toLowerCase() === preset.name.toLowerCase(),
                          ),
                      ).map((preset) => (
                        <option key={preset.slug} value={`preset:${preset.slug}`}>
                          {preset.name} ({preset.sector})
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Signal Type
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as EventCategory)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {(Object.keys(EVENT_CATEGORY_LABELS) as EventCategory[]).map((cat) => (
                      <option key={cat} value={cat}>
                        {EVENT_CATEGORY_LABELS[cat]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Headline</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Announced Q4 enterprise bundle discount"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Details</label>
                <textarea
                  rows={3}
                  value={detail}
                  onChange={(e) => setDetail(e.target.value)}
                  placeholder="Observed evidence and strategic context..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Financial Impact
                  </label>
                  <select
                    value={impact}
                    onChange={(e) => setImpact(e.target.value as FinancialImpact)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                  >
                    {(Object.keys(FINANCIAL_IMPACT_LABELS) as FinancialImpact[]).map((k) => (
                      <option key={k} value={k}>
                        {FINANCIAL_IMPACT_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Price Snapshot ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={priceSnapshot}
                    onChange={(e) => setPriceSnapshot(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Event Date
                  </label>
                  <input
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Source URL (Optional)
                </label>
                <input
                  type="url"
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowLogModal(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Commit to Memory'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
