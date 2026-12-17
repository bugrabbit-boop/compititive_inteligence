import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Globe,
  Link2,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  BrandColor,
  CompetitorProfile,
  EventCategory,
  FinancialImpact,
  HiringVelocity,
  UserWorkspaceProfile,
} from '../types/intel';

interface CompetitorsViewProps {
  profile: UserWorkspaceProfile | null;
  competitors: CompetitorProfile[];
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
  }) => Promise<void>;
  onDeleteCompetitor: (id: string) => Promise<void>;
  onSaveResearchedEvent: (payload: {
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
}

interface ResearchedEventDraft {
  category: EventCategory;
  title: string;
  detail: string;
  financialImpact: FinancialImpact;
  eventDate: string;
  sourceUrl: string;
}

export function CompetitorsView({
  profile,
  competitors,
  onAddCompetitor,
  onDeleteCompetitor,
  onSaveResearchedEvent,
}: CompetitorsViewProps) {
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [website, setWebsite] = useState('');
  const [sector, setSector] = useState(profile?.sector || 'Enterprise SaaS');
  const [brandColor, setBrandColor] = useState<BrandColor>('blue');
  const [price, setPrice] = useState('35');
  const [arr, setArr] = useState('$25M ARR');
  const [hiringVelocity, setHiringVelocity] = useState<HiringVelocity>('moderate');
  const [share, setShare] = useState('25');
  const [products, setProducts] = useState('');
  const [summary, setSummary] = useState('');
  const [saving, setSaving] = useState(false);

  // Live Web Research state
  const [researchTarget, setResearchTarget] = useState<CompetitorProfile | null>(null);
  const [researchLoading, setResearchLoading] = useState(false);
  const [researchSummary, setResearchSummary] = useState('');
  const [researchedEvents, setResearchedEvents] = useState<ResearchedEventDraft[]>([]);
  const [citations, setCitations] = useState<Array<{ url: string; title?: string }>>([]);
  const [savedIndices, setSavedIndices] = useState<number[]>([]);

  // URL Extractor state
  const [extractCompetitorId, setExtractCompetitorId] = useState<string>('');
  const [extractUrl, setExtractUrl] = useState('');
  const [extractLoading, setExtractLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await onAddCompetitor({
        name: name.trim(),
        website: website.trim(),
        sector: sector.trim() || 'SaaS',
        brandColor,
        currentPriceMonthly: Number(price) || 0,
        estimatedArr: arr.trim() || 'Undisclosed',
        hiringVelocity,
        marketSharePct: Number(share) || 10,
        keyProducts: products.trim(),
        summary: summary.trim(),
      });
      setName('');
      setWebsite('');
      setProducts('');
      setSummary('');
      setShowAdd(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to add competitor.');
    } finally {
      setSaving(false);
    }
  };

  const handleRunWebResearch = async (comp: CompetitorProfile) => {
    setResearchTarget(comp);
    setResearchLoading(true);
    setResearchSummary('');
    setResearchedEvents([]);
    setCitations([]);
    setSavedIndices([]);
    setError(null);

    try {
      const res = await fetch('/api/intel/research', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          competitorName: comp.name,
          website: comp.website,
          sector: comp.sector,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Web research failed.');
      setResearchSummary(data.summary || '');
      setResearchedEvents(data.events || []);
      setCitations(data.citations || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to run web research.');
    } finally {
      setResearchLoading(false);
    }
  };

  const handleSaveFoundEvent = async (evt: ResearchedEventDraft, idx: number) => {
    if (!researchTarget) return;
    await onSaveResearchedEvent({
      competitorId: researchTarget.id,
      competitorName: researchTarget.name,
      category: evt.category,
      title: evt.title,
      detail: evt.detail,
      financialImpact: evt.financialImpact,
      priceSnapshot: researchTarget.currentPriceMonthly,
      eventDate: evt.eventDate || new Date().toISOString().slice(0, 10),
      sourceUrl: evt.sourceUrl || '',
      verified: Boolean(evt.sourceUrl),
    });
    setSavedIndices((prev) => [...prev, idx]);
  };

  const handleExtractUrl = async (e: FormEvent) => {
    e.preventDefault();
    const targetComp = competitors.find((c) => c.id === extractCompetitorId) || competitors[0];
    if (!targetComp) {
      setError('Add a competitor first before extracting a source URL.');
      return;
    }
    setExtractLoading(true);
    setError(null);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/intel/extract-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: extractUrl.trim(),
          competitorName: targetComp.name,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to analyze URL.');
      await onSaveResearchedEvent({
        competitorId: targetComp.id,
        competitorName: targetComp.name,
        category: data.category || 'messaging',
        title: data.title || `Intelligence extracted from ${targetComp.name}`,
        detail: data.detail || '',
        financialImpact: data.financialImpact || 'neutral',
        priceSnapshot: Number(data.priceSnapshot) || targetComp.currentPriceMonthly,
        eventDate: data.eventDate || new Date().toISOString().slice(0, 10),
        sourceUrl: data.sourceUrl || extractUrl.trim(),
        verified: true,
      });
      setExtractUrl('');
      setStatusMessage(`Extracted and saved verified signal for ${targetComp.name} into 6-month memory.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to extract URL.');
    } finally {
      setExtractLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Competitors, Financial Matrix & Live Research
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Compare pricing, ARR velocity, hiring signals, and fetch grounded web intelligence
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Competitor</span>
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      {statusMessage && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* URL Context Extractor */}
      <form
        onSubmit={handleExtractUrl}
        className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row items-stretch md:items-center gap-3"
      >
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 shrink-0">
          <Link2 className="w-4 h-4 text-blue-600" />
          <span>Ingest Public URL</span>
        </div>
        <select
          aria-label="Select competitor for URL"
          value={extractCompetitorId || competitors[0]?.id || ''}
          onChange={(e) => setExtractCompetitorId(e.target.value)}
          className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-slate-50 text-slate-800 focus:outline-none focus:border-blue-500"
        >
          {competitors.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <input
          type="url"
          required
          value={extractUrl}
          onChange={(e) => setExtractUrl(e.target.value)}
          placeholder="https://competitor.com/pricing or announcement URL..."
          className="flex-1 min-w-0 px-3 py-2 text-xs border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
        />
        <button
          type="submit"
          disabled={extractLoading || competitors.length === 0}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {extractLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Globe className="w-3.5 h-3.5" />}
          <span>{extractLoading ? 'Extracting...' : 'Extract & Remember'}</span>
        </button>
      </form>

      {/* Competitive Landscape Comparison Matrix (Screenshot 2 Layout Inspiration) */}
      {competitors.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 overflow-x-auto">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Competitive & Financial Comparison Matrix
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Side-by-side benchmark against {profile?.companyName || 'Our Company'}
            </p>
          </div>

          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-slate-200 text-xs">
                <th className="py-3 pr-4 font-semibold text-slate-500 w-48">Dimension</th>
                <th className="py-3 px-4 font-semibold text-blue-700 bg-blue-50/50 rounded-tl-lg">
                  {profile?.companyName || 'Our Company'} (Us)
                </th>
                {competitors.map((c) => (
                  <th key={c.id} className="py-3 px-4 font-semibold text-slate-900">
                    {c.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              <tr>
                <td className="py-3 pr-4 font-medium text-slate-700">Monthly Seat Price</td>
                <td className="py-3 px-4 font-mono font-semibold text-blue-700 bg-blue-50/30">
                  $24 / seat
                </td>
                {competitors.map((c) => (
                  <td key={c.id} className="py-3 px-4 font-mono text-slate-800">
                    ${c.currentPriceMonthly} / seat
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-slate-700">Estimated ARR / Scale</td>
                <td className="py-3 px-4 text-slate-700 bg-blue-50/30">Growth Partner Tier</td>
                {competitors.map((c) => (
                  <td key={c.id} className="py-3 px-4 font-mono text-slate-700">
                    {c.estimatedArr || 'Undisclosed'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-slate-700">Hiring Velocity</td>
                <td className="py-3 px-4 text-emerald-700 font-medium bg-blue-50/30">
                  Focused AI Expansion
                </td>
                {competitors.map((c) => (
                  <td key={c.id} className="py-3 px-4 capitalize text-slate-700">
                    {c.hiringVelocity}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-slate-700">Market Mindshare</td>
                <td className="py-3 px-4 text-slate-700 bg-blue-50/30">Challenger</td>
                {competitors.map((c) => (
                  <td key={c.id} className="py-3 px-4 font-mono text-slate-700">
                    {c.marketSharePct}%
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-slate-700">Core Products</td>
                <td className="py-3 px-4 text-slate-700 bg-blue-50/30">
                  {profile?.coreAdvantage || 'Fast onboarding'}
                </td>
                {competitors.map((c) => (
                  <td key={c.id} className="py-3 px-4 text-slate-600">
                    {c.keyProducts || c.sector}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </section>
      )}

      {/* Competitor Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {competitors.map((comp) => (
          <article
            key={comp.id}
            className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 truncate">{comp.name}</h3>
                  <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                    <span>{comp.sector}</span>
                    {comp.isDemo && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Demo data</span>
                      </>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void onDeleteCompetitor(comp.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                  aria-label={`Remove ${comp.name}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <p className="mt-3 text-xs text-slate-600 leading-relaxed">{comp.summary}</p>

              <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-500">Price:</span>{' '}
                  <span className="font-mono font-semibold text-slate-900">
                    ${comp.currentPriceMonthly}/mo
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">Scale:</span>{' '}
                  <span className="font-mono font-semibold text-slate-900">{comp.estimatedArr}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              {comp.website ? (
                <a
                  href={comp.website}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 truncate"
                >
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{comp.website.replace(/^https?:\/\//, '')}</span>
                </a>
              ) : (
                <span />
              )}

              <button
                type="button"
                onClick={() => void handleRunWebResearch(comp)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Live Web Research</span>
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* Live Web Research Modal */}
      {researchTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl shadow-xl overflow-hidden max-h-[85vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Live Web Research: {researchTarget.name}
                </h3>
                <p className="text-xs text-slate-500">
                  Grounded public intelligence ready to commit to 6-month memory
                </p>
              </div>
              <button
                type="button"
                onClick={() => setResearchTarget(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              {researchLoading ? (
                <div className="py-12 flex flex-col items-center justify-center gap-3 text-xs text-slate-600">
                  <Loader2 className="w-6 h-6 text-blue-600 animate-spin" />
                  <span>Searching public announcements, pricing, and financial moves...</span>
                </div>
              ) : (
                <>
                  {researchSummary && (
                    <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
                      {researchSummary}
                    </div>
                  )}

                  {researchedEvents.map((evt, idx) => {
                    const isSaved = savedIndices.includes(idx);
                    return (
                      <div key={idx} className="p-4 rounded-lg border border-slate-200 space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <div className="text-sm font-semibold text-slate-900">{evt.title}</div>
                          <button
                            type="button"
                            disabled={isSaved}
                            onClick={() => void handleSaveFoundEvent(evt, idx)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                              isSaved
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-blue-600 text-white hover:bg-blue-700'
                            }`}
                          >
                            {isSaved ? 'Saved to Memory' : 'Store in Memory'}
                          </button>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">{evt.detail}</p>
                        <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                          <span className="capitalize">{evt.category.replace('_', ' ')}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">{evt.eventDate}</span>
                          {evt.sourceUrl && (
                            <>
                              <span aria-hidden="true">·</span>
                              <a
                                href={evt.sourceUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-blue-600 hover:underline truncate max-w-xs"
                              >
                                Source link
                              </a>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {citations.length > 0 && (
                    <div className="pt-3 border-t border-slate-200">
                      <h4 className="text-xs font-semibold text-slate-700 mb-2">
                        Verified Web Citations
                      </h4>
                      <ul className="space-y-1 text-xs">
                        {citations.map((c) => (
                          <li key={c.url}>
                            <a
                              href={c.url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-blue-600 hover:underline break-all"
                            >
                              {c.title || c.url}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add Competitor Modal */}
      {showAdd && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">Track New Competitor</h3>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Name</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Stripe Billing"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Website</label>
                  <input
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://example.com"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Sector</label>
                  <input
                    value={sector}
                    onChange={(e) => setSector(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Monthly Price ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Estimated ARR
                  </label>
                  <input
                    value={arr}
                    onChange={(e) => setArr(e.target.value)}
                    placeholder="$40M ARR (+22%)"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Hiring Velocity
                  </label>
                  <select
                    value={hiringVelocity}
                    onChange={(e) => setHiringVelocity(e.target.value as HiringVelocity)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="low">Low / Frozen</option>
                    <option value="moderate">Moderate</option>
                    <option value="high">High</option>
                    <option value="aggressive">Aggressive AI Push</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Market Share (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={share}
                    onChange={(e) => setShare(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Chart Color
                  </label>
                  <select
                    value={brandColor}
                    onChange={(e) => setBrandColor(e.target.value as BrandColor)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="amber">Amber</option>
                    <option value="blue">Blue</option>
                    <option value="rose">Rose</option>
                    <option value="emerald">Emerald</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Key Products
                </label>
                <input
                  value={products}
                  onChange={(e) => setProducts(e.target.value)}
                  placeholder="Core Platform, Billing API, Enterprise Audit"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Strategic Summary
                </label>
                <textarea
                  rows={2}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Brief positioning notes..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg resize-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Add Competitor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
