import { useState, type FormEvent } from 'react';
import { Building2, CheckCircle2, Sparkles } from 'lucide-react';
import { INTEL_LIMITS, type UserWorkspaceProfile } from '../types/intel';

interface SettingsViewProps {
  profile: UserWorkspaceProfile | null;
  onSaveProfile: (updates: {
    companyName: string;
    sector: string;
    coreAdvantage: string;
  }) => Promise<void>;
  onSeedDemo: () => Promise<void>;
  seeding: boolean;
}

export function SettingsView({
  profile,
  onSaveProfile,
  onSeedDemo,
  seeding,
}: SettingsViewProps) {
  const [companyName, setCompanyName] = useState(profile?.companyName || 'TechNova Partner Group');
  const [sector, setSector] = useState(profile?.sector || 'B2B SaaS & FinTech Workflow');
  const [coreAdvantage, setCoreAdvantage] = useState(
    profile?.coreAdvantage ||
      'Fast 15-minute onboarding, transparent pricing, and cumulative AI strategy.',
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      await onSaveProfile({ companyName, sector, coreAdvantage });
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="text-lg font-bold text-slate-900">Partner Company Profile</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Aria and the SWOT engine benchmark every competitor move against your company profile
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
      >
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Building2 className="w-4 h-4 text-blue-600" />
          <span>Our Strategic Positioning</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Company / Partner Name
            </label>
            <input
              required
              maxLength={INTEL_LIMITS.MAX_NAME}
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Primary Business Sector
            </label>
            <input
              required
              maxLength={INTEL_LIMITS.MAX_SECTOR}
              value={sector}
              onChange={(e) => setSector(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Core Differentiation & Financial Advantage
          </label>
          <textarea
            rows={3}
            maxLength={INTEL_LIMITS.MAX_ADVANTAGE}
            value={coreAdvantage}
            onChange={(e) => setCoreAdvantage(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg resize-none"
          />
        </div>

        <div className="flex items-center justify-between pt-2">
          {saved ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="w-4 h-4" />
              <span>Partner profile saved</span>
            </span>
          ) : (
            <span />
          )}
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>

      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            6-Month Cumulative Demo Dataset
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Loads TaskFlow, WorkSphere, and PlanEdge with 8 historical moves spanning July–December
            2026 (labeled Demo data).
          </p>
        </div>
        <button
          type="button"
          onClick={() => void onSeedDemo()}
          disabled={seeding}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-blue-600" />
          <span>{seeding ? 'Loading...' : 'Load 6-Month Case Study'}</span>
        </button>
      </div>
    </div>
  );
}
