import {
  AlertTriangle,
  BrainCircuit,
  CheckCircle2,
  Compass,
  Loader2,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import type { PredictionKind, StrategicPrediction } from '../types/intel';

interface SwotForecastViewProps {
  predictions: StrategicPrediction[];
  executiveBrief: string;
  analyzing: boolean;
  hasData: boolean;
  onRunAnalysis: () => Promise<void>;
}

const SWOT_QUADRANTS: Array<{
  kind: PredictionKind;
  letter: string;
  label: string;
  cardBg: string;
  badgeBg: string;
  accentText: string;
}> = [
  {
    kind: 'strength',
    letter: 'S',
    label: 'Strengths',
    cardBg: 'bg-emerald-50/60 border-emerald-200',
    badgeBg: 'bg-emerald-600 text-white',
    accentText: 'text-emerald-800',
  },
  {
    kind: 'weakness',
    letter: 'W',
    label: 'Weaknesses',
    cardBg: 'bg-red-50/60 border-red-200',
    badgeBg: 'bg-red-600 text-white',
    accentText: 'text-red-800',
  },
  {
    kind: 'opportunity',
    letter: 'O',
    label: 'Opportunities',
    cardBg: 'bg-blue-50/60 border-blue-200',
    badgeBg: 'bg-blue-600 text-white',
    accentText: 'text-blue-800',
  },
  {
    kind: 'threat',
    letter: 'T',
    label: 'Threats',
    cardBg: 'bg-amber-50/60 border-amber-200',
    badgeBg: 'bg-amber-600 text-white',
    accentText: 'text-amber-800',
  },
];

export function SwotForecastView({
  predictions,
  executiveBrief,
  analyzing,
  hasData,
  onRunAnalysis,
}: SwotForecastViewProps) {
  const forecasts = predictions.filter((p) => p.kind === 'forecast');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Financial Sector Forecasts & Strategic SWOT
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Evidence-backed predictions, risk severity, and recommended partner plays
          </p>
        </div>

        <button
          type="button"
          onClick={() => void onRunAnalysis()}
          disabled={analyzing || !hasData}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
        >
          {analyzing ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <BrainCircuit className="w-3.5 h-3.5" />
          )}
          <span>{analyzing ? 'Recalculating Forecasts...' : 'Refresh Forecasts & SWOT'}</span>
        </button>
      </div>

      {executiveBrief && (
        <div className="bg-slate-900 text-slate-100 rounded-xl p-6 border border-slate-800">
          <div className="text-xs font-semibold text-blue-400">Executive Partner Briefing</div>
          <p className="mt-2 text-sm text-slate-200 leading-relaxed">{executiveBrief}</p>
        </div>
      )}

      {/* Financial & Business Sector Forecasts */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-blue-600" />
          <h3 className="text-sm font-semibold text-slate-900">
            Financial & Business Sector Predictions
          </h3>
        </div>

        {forecasts.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-6 text-xs text-slate-500">
            Run "Refresh Forecasts & SWOT" to generate financial predictions from your cumulative
            6-month competitor memory.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {forecasts.map((item) => (
              <article
                key={item.id}
                className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <h4 className="text-sm font-bold text-slate-900">{item.title}</h4>
                  <span className="font-mono text-xs font-semibold text-blue-700 shrink-0">
                    {item.confidence}% conf.
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{item.summary}</p>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-100 text-xs text-slate-700">
                  <span className="font-semibold text-slate-900">Partner Action: </span>
                  {item.suggestedAction}
                </div>
                <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-2">
                  <span>Horizon: {item.horizon}</span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">Impact: {item.severity}</span>
                  {item.evidenceTitles && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Evidence: {item.evidenceTitles}</span>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Strategic SWOT Grid (Screenshot 3 Layout Inspiration) */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Compass className="w-4 h-4 text-slate-700" />
          <h3 className="text-sm font-semibold text-slate-900">Strategic SWOT Analysis</h3>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {SWOT_QUADRANTS.map((quad) => {
            const items = predictions.filter((p) => p.kind === quad.kind);
            return (
              <div key={quad.kind} className={`border rounded-xl p-5 space-y-4 ${quad.cardBg}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center ${quad.badgeBg}`}
                    >
                      {quad.letter}
                    </span>
                    <h4 className={`text-sm font-bold ${quad.accentText}`}>{quad.label}</h4>
                  </div>
                  <span className="text-xs font-mono text-slate-600">{items.length} signals</span>
                </div>

                {items.length === 0 ? (
                  <p className="text-xs text-slate-600">
                    No {quad.label.toLowerCase()} generated yet. Refresh analysis to populate.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        className="bg-white/90 border border-slate-200/80 rounded-lg p-3.5 space-y-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2 min-w-0">
                            {quad.kind === 'threat' ? (
                              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                            ) : quad.kind === 'weakness' ? (
                              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                            ) : (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                            )}
                            <span className="text-xs font-bold text-slate-900">{item.title}</span>
                          </div>
                          <span className="text-[11px] font-mono text-slate-500 shrink-0">
                            {item.confidence}%
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">{item.summary}</p>
                        <div className="text-[11px] text-slate-700 pt-1">
                          <span className="font-semibold">Action:</span> {item.suggestedAction}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
