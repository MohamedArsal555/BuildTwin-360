import { useState } from 'react';
import { BookOpen, ShieldCheck } from 'lucide-react';
import { KpiDictionaryGovernanceModule } from './KpiDictionaryGovernanceModule';
import { AnalyticsDataQualityModule } from './AnalyticsDataQualityModule';

export function AnalyticsFrameworkContainer() {
  const [activeSubTab, setActiveSubTab] = useState('KPI_DICTIONARY');

  return (
    <div className="flex flex-col gap-5">
      {/* Clean Sub-Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-surface-border bg-surface-card px-4 py-3 shadow-2xs">
        <div className="flex items-center gap-1 rounded-lg border border-surface-border bg-surface-subtle p-0.5">
          <button
            type="button"
            onClick={() => setActiveSubTab('KPI_DICTIONARY')}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              activeSubTab === 'KPI_DICTIONARY'
                ? 'bg-brand-600 text-white'
                : 'text-ink-600 hover:bg-white'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>KPI Dictionary</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('DATA_QUALITY')}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              activeSubTab === 'DATA_QUALITY'
                ? 'bg-brand-600 text-white'
                : 'text-ink-600 hover:bg-white'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Data Quality Rules</span>
          </button>
        </div>

        <span className="text-[11px] font-medium text-ink-500">
          Domain Formula &amp; Data Integrity Governance
        </span>
      </div>

      {activeSubTab === 'KPI_DICTIONARY' && <KpiDictionaryGovernanceModule />}
      {activeSubTab === 'DATA_QUALITY' && <AnalyticsDataQualityModule />}
    </div>
  );
}
