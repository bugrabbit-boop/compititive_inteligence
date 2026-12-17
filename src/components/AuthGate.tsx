import { useState, type FormEvent } from 'react';
import { ArrowRight, BrainCircuit, Mic, TrendingUp, UserCheck } from 'lucide-react';
import { signInAsGuest, signInPartner } from '../services/intelService';
import type { PartnerUser } from '../types/intel';

interface AuthGateProps {
  onSignIn: (user: PartnerUser) => void;
}

export function AuthGate({ onSignIn }: AuthGateProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handlePartnerSignIn = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter your name or choose Quick Guest Sign-In.');
      return;
    }
    setError(null);
    const partner = signInPartner({
      displayName: name.trim(),
      email: email.trim() || undefined,
      companyName: companyName.trim() || undefined,
    });
    onSignIn(partner);
  };

  const handleGuestAccess = () => {
    setError(null);
    onSignIn(signInAsGuest());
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
          onClick={handleGuestAccess}
          className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Quick Guest Sign-In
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

              <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
                Open access for all partners and teammates across any browser link. Sign in with your
                name below or enter immediately as a guest to track real-world competitors and talk
                with Aria.
              </p>

              {error && (
                <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {error}
                </div>
              )}

              <form onSubmit={handlePartnerSignIn} className="mt-6 space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="partner-name"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Your Name
                    </label>
                    <input
                      id="partner-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g., Harini or Alex"
                      className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="partner-email"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Work Email (Optional)
                    </label>
                    <input
                      id="partner-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="partner@company.com"
                      className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="partner-company"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Company / Team Name (Optional)
                  </label>
                  <input
                    id="partner-company"
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g., TechNova Partner Group"
                    className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>Sign In & Open Workspace</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleGuestAccess}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 text-sm font-semibold hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <UserCheck className="w-4 h-4 text-blue-600" />
                    <span>Continue as Guest</span>
                  </button>
                </div>
              </form>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 text-xs text-slate-500">
              Open Partner Access · Persistent Local Workspace · Live Web Grounding · Neural Voice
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
