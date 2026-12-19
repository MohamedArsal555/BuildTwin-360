import { useState } from 'react';
import { FileSpreadsheet, LineChart, ShieldAlert, TrendingDown } from 'lucide-react';
import { ModulePageHeading } from '@/design-system/components/ModulePageHeading/ModulePageHeading';
import { AnalyticsFrameworkContainer } from '../components/AnalyticsFrameworkContainer';
import { DelayRiskForecastView } from '../components/DelayRiskForecastView';
import { ProjectHealthEvmView } from '../components/ProjectHealthEvmView';
import { QualityNcrIntelligenceView } from '../components/QualityNcrIntelligenceView';

const TABS = [
  { id: 'DELAY_RISK', label: 'Delay-Risk & Forecast', icon: TrendingDown },
  { id: 'QUALITY_NCR', label: 'Quality & NCR Intelligence', icon: ShieldAlert },
  { id: 'PROJECT_HEALTH', label: 'Project Health & EVM', icon: LineChart },
  { id: 'FRAMEWORK_SPEC', label: 'Metric Governance', icon: FileSpreadsheet },
];

export function AnalyticsListPage() {
  const [activeTab, setActiveTab] = useState('DELAY_RISK');

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <ModulePageHeading>Construction Intelligence</ModulePageHeading>
      </div>

      <div className="border-b border-surface-border">
        <nav className="flex flex-wrap items-center gap-6" aria-label="Construction Intelligence tabs">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 border-b-2 py-2.5 px-1 text-xs font-semibold whitespace-nowrap transition-colors ${
                  isActive
                    ? 'border-brand-600 text-brand-700'
                    : 'border-transparent text-ink-500 hover:border-ink-300 hover:text-ink-800'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {activeTab === 'DELAY_RISK' && (
        <DelayRiskForecastView onNavigateToQuality={() => setActiveTab('QUALITY_NCR')} />
      )}
      {activeTab === 'QUALITY_NCR' && <QualityNcrIntelligenceView />}
      {activeTab === 'PROJECT_HEALTH' && <ProjectHealthEvmView />}
      {activeTab === 'FRAMEWORK_SPEC' && <AnalyticsFrameworkContainer />}
    </div>
  );
}
