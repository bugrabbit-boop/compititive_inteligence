import { useState } from 'react';
import { ArrowRight, BrainCircuit, Mic, TrendingUp } from 'lucide-react';
import { signInWithGoogle } from '../lib/firebase';

export function AuthGate() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to sign in with Google.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      <header className="px-6 py-4 border-b border-slate-200 bg-white flex items-center justify-between gap-8">
        <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          CompetitorIQ
        </span>
        <span className="text-xs text-slate-500 hidden sm:inline whitespace-nowrap shrink-0">
          Cumulative Competitive & Financial Intelligence
        </span>
        <button
          type="button"
          onClick={handleSignIn}
          disabled={loading}
          className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {loading ? 'Signing in...' : 'Sign in with Google'}
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold text-blue-600 mb-3">
                Don't Just Track Competitors. Understand Their Next Move.
              </p>

              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance leading-tight">
                Cumulative 6-month market memory and voice-guided financial intelligence.
              </h1>

              <p className="mt-4 text-base text-slate-600 leading-relaxed max-w-xl">
                Weekly snapshots miss long-horizon strategy shifts. CompetitorIQ remembers six
                months of pricing changes, launches, hiring velocity, and financial moves—then lets
                business partners converse directly with a humanoid AI strategist.
              </p>

              {error && (
                <div className="mt-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
                  {error}
                </div>
              )}
            </div>

            <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center gap-4">
              <button
                type="button"
                onClick={handleSignIn}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>{loading ? 'Connecting Partner Account...' : 'Continue with Google'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <span className="text-xs text-slate-500">
                Persistent Firestore Memory · Live Web Grounding · Neural Voice
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 bg-slate-900 text-slate-100 rounded-xl p-8 flex flex-col justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-300">Built for Business Partners</h2>
              <div className="mt-6 space-y-5">
                <div className="flex items-start gap-3.5">
                  <BrainCircuit className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-semibold text-white">6-Month Cumulative Memory</h3>
                    <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                      Connects pricing drops, AI hiring surges, and partnerships across months to
                      reveal hidden competitor playbooks.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <TrendingUp className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-semibold text-white">Financial & Sector Forecasts</h3>
                    <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                      Predicts margin pressure, seat compression, and sector opportunities with
                      calibrated confidence and cited evidence.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <Mic className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-semibold text-white">Humanoid Talking Advisor</h3>
                    <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                      Speak naturally or type questions to receive real-time spoken executive
                      briefings from Aria, your AI strategist.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-5 border-t border-slate-800 text-xs text-slate-400">
              Evidence-backed intelligence for executive product, finance, and partner teams.
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
