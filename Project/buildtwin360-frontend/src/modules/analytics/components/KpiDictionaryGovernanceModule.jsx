import { useMemo, useState } from 'react';
import { CheckCircle2, Clock, Eye, Search, ShieldCheck, UserCheck } from 'lucide-react';
import { Button, Modal, StatusPill, Table } from '@/design-system';
import { BUILDTWIN_KPI_DICTIONARY } from '../constants/kpiDictionaryData';

const STATUS_TONE = {
  APPROVED: 'success',
  IN_REVIEW: 'warning',
  DRAFT: 'info',
};

export function KpiDictionaryGovernanceModule() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedMetric, setSelectedMetric] = useState(null);

  const governanceData = useMemo(
    () =>
      BUILDTWIN_KPI_DICTIONARY.map((kpi, idx) => ({
        ...kpi,
        governanceStatus: idx % 6 === 0 ? 'DRAFT' : idx % 5 === 0 ? 'IN_REVIEW' : 'APPROVED',
        version: 'v1.2',
        steward: kpi.ownerRole,
        lastApprovedDate: '2026-08-15',
      })),
    []
  );

  const categories = useMemo(
    () => ['ALL', ...Array.from(new Set(governanceData.map((kpi) => kpi.category)))],
    [governanceData]
  );

  const filteredMetrics = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return governanceData.filter((kpi) => {
      if (selectedCategory !== 'ALL' && kpi.category !== selectedCategory) return false;
      if (selectedStatus !== 'ALL' && kpi.governanceStatus !== selectedStatus) return false;
      if (!term) return true;
      return (
        kpi.code.toLowerCase().includes(term) ||
        kpi.name.toLowerCase().includes(term) ||
        kpi.businessPurpose.toLowerCase().includes(term) ||
        kpi.steward.toLowerCase().includes(term)
      );
    });
  }, [governanceData, selectedCategory, selectedStatus, searchTerm]);

  const stats = useMemo(() => {
    const total = governanceData.length;
    const approved = governanceData.filter((d) => d.governanceStatus === 'APPROVED').length;
    const draft = governanceData.filter((d) => d.governanceStatus === 'DRAFT').length;
    const review = governanceData.filter((d) => d.governanceStatus === 'IN_REVIEW').length;
    return { total, approved, draft, review };
  }, [governanceData]);

  const columns = [
    {
      key: 'name',
      header: 'Metric',
      render: (kpi) => (
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-[11px] font-semibold text-brand-700 bg-brand-50 px-2 py-0.5 rounded border border-brand-200 shrink-0">
            {kpi.code}
          </span>
          <span className="font-semibold text-xs text-ink-900">{kpi.name}</span>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Domain',
      render: (kpi) => (
        <span className="rounded-md bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-ink-700 border border-surface-border">
          {kpi.category}
        </span>
      ),
    },
    {
      key: 'steward',
      header: 'Steward',
      render: (kpi) => (
        <div className="flex items-center gap-1.5 text-xs text-ink-700">
          <UserCheck className="h-3.5 w-3.5 text-ink-400 shrink-0" />
          <span className="truncate max-w-[160px]">{kpi.steward}</span>
        </div>
      ),
    },
    {
      key: 'refreshTrigger',
      header: 'Refresh SLA',
      render: (kpi) => (
        <span className="text-xs text-ink-600 line-clamp-1">{kpi.refreshTrigger}</span>
      ),
    },
    {
      key: 'governanceStatus',
      header: 'Status',
      render: (kpi) => (
        <StatusPill
          status={kpi.governanceStatus.replace('_', ' ')}
          tone={STATUS_TONE[kpi.governanceStatus] || 'neutral'}
        />
      ),
    },
    {
      key: 'actions',
      header: 'Spec',
      className: 'text-right',
      render: (kpi) => (
        <Button size="xs" variant="outline" onClick={() => setSelectedMetric(kpi)} className="text-xs">
          <Eye className="mr-1 h-3.5 w-3.5 text-brand-600" /> View
        </Button>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      {/* 4 Clean Governance KPI Cards */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="rounded-xl border border-surface-border bg-surface-card p-4 shadow-2xs">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">Defined Metrics</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-ink-900">{stats.total}</span>
            <span className="text-[11px] text-ink-500">v1.2</span>
          </div>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface-card p-4 shadow-2xs">
          <div className="flex items-center justify-between text-ink-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Approved</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-ink-900">{stats.approved}</span>
            <span className="text-[11px] text-emerald-700 font-medium">Production active</span>
          </div>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface-card p-4 shadow-2xs">
          <div className="flex items-center justify-between text-ink-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">In Review</span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-ink-900">{stats.review}</span>
            <span className="text-[11px] text-ink-500">Domain review</span>
          </div>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface-card p-4 shadow-2xs">
          <div className="flex items-center justify-between text-ink-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Draft</span>
            <ShieldCheck className="h-4 w-4 text-brand-600" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-ink-900">{stats.draft}</span>
            <span className="text-[11px] text-ink-500">Pending sign-off</span>
          </div>
        </div>
      </div>

      {/* Filter & Registry Table */}
      <div className="flex flex-col gap-3 rounded-xl border border-surface-border bg-surface-card p-4 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-surface-border pb-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
            <input
              type="text"
              placeholder="Search code, metric, or steward..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-lg border border-surface-border bg-white py-1.5 pl-8 pr-3 text-xs outline-none focus:border-brand-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="rounded-lg border border-surface-border bg-white px-2.5 py-1.5 text-xs text-ink-700 outline-none"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'ALL' ? 'All Domains' : cat}
                </option>
              ))}
            </select>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="rounded-lg border border-surface-border bg-white px-2.5 py-1.5 text-xs text-ink-700 outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value="APPROVED">Approved</option>
              <option value="IN_REVIEW">In Review</option>
              <option value="DRAFT">Draft</option>
            </select>
          </div>
        </div>

        <Table
          columns={columns}
          data={filteredMetrics}
          rowKey={(kpi) => kpi.id || kpi.code}
          emptyMessage="No KPI definitions match the active filter."
        />
      </div>

      {/* Governance & Formula Spec Modal */}
      {selectedMetric && (
        <Modal
          open={Boolean(selectedMetric)}
          onClose={() => setSelectedMetric(null)}
          title={`${selectedMetric.code} — ${selectedMetric.name}`}
          size="lg"
        >
          <div className="flex flex-col gap-4 text-xs text-ink-800">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-surface-border pb-3">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-brand-700 bg-brand-50 px-2 py-0.5 rounded border border-brand-200">
                  {selectedMetric.code}
                </span>
                <span className="rounded-md bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-ink-700 border border-surface-border">
                  {selectedMetric.category}
                </span>
              </div>
              <StatusPill
                status={selectedMetric.governanceStatus.replace('_', ' ')}
                tone={STATUS_TONE[selectedMetric.governanceStatus] || 'neutral'}
              />
            </div>

            <div>
              <h4 className="font-semibold text-ink-900 mb-1">Business Purpose</h4>
              <p className="rounded-lg bg-surface-subtle p-3 text-ink-700 leading-relaxed">
                {selectedMetric.businessPurpose}
              </p>
            </div>

            {selectedMetric.formula && (
              <div>
                <h4 className="font-semibold text-ink-900 mb-1">Calculation Formula</h4>
                <div className="rounded-lg bg-slate-900 p-3 text-emerald-300 font-mono text-xs overflow-x-auto">
                  {selectedMetric.formula}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
              <div className="rounded-lg bg-surface-subtle p-3 border border-surface-border">
                <div className="font-semibold text-ink-900 mb-1">Data Steward</div>
                <div className="text-ink-700">{selectedMetric.steward}</div>
              </div>
              <div className="rounded-lg bg-surface-subtle p-3 border border-surface-border">
                <div className="font-semibold text-ink-900 mb-1">Refresh Trigger</div>
                <div className="text-ink-700">{selectedMetric.refreshTrigger}</div>
              </div>
            </div>

            <div>
              <h4 className="font-semibold text-ink-900 mb-1">Source Tables &amp; Exclusions</h4>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {(selectedMetric.sourceTables || []).map((tbl) => (
                  <span key={tbl} className="rounded bg-slate-100 text-slate-800 font-mono text-[11px] px-2 py-0.5 border border-slate-200">
                    {tbl}
                  </span>
                ))}
              </div>
              {selectedMetric.exclusions && (
                <p className="text-[11px] text-ink-600">{selectedMetric.exclusions}</p>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
