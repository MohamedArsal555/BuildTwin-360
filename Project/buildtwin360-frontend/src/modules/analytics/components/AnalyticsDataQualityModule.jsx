import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Eye, Play, ShieldCheck } from 'lucide-react';
import { Button, Modal, StatusPill, Table } from '@/design-system';
import { useToastStore } from '@/design-system/components/Toast/Toast';

const RULES_DATA = [
  {
    id: 'DQ-01',
    name: 'Non-Negative DPR Quantity Check',
    type: 'RANGE_SANITY',
    targetTable: 'dpr_activity_progress',
    targetColumn: 'qty_today',
    description: 'Ensures physical daily quantity logged on DPR is >= 0.',
    threshold: '0 Violations',
    status: 'PASSED',
    scannedRows: 14250,
    violations: 0,
    severity: 'HIGH',
    resolution: 'Reject DPR submission automatically if qty_today < 0.',
  },
  {
    id: 'DQ-02',
    name: 'Schedule Index Boundary (0.0 – 2.5)',
    type: 'RANGE_SANITY',
    targetTable: 'analytics_project_metrics',
    targetColumn: 'spi',
    description: 'Validates SPI stays within [0.0, 2.5] to catch arithmetic outliers.',
    threshold: '0.00% anomaly',
    status: 'PASSED',
    scannedRows: 850,
    violations: 0,
    severity: 'HIGH',
    resolution: 'Cap extreme SPI at 2.50 and log anomaly.',
  },
  {
    id: 'DQ-03',
    name: 'Orphan DPR Activity Linkage',
    type: 'FOREIGN_KEY_INTEGRITY',
    targetTable: 'dpr_activity_progress',
    targetColumn: 'activity_id',
    description: 'Verifies every DPR progress record links to a valid parent WBS activity.',
    threshold: '100% Integrity',
    status: 'PASSED',
    scannedRows: 14250,
    violations: 0,
    severity: 'CRITICAL',
    resolution: 'Enforce DB Foreign Key constraint.',
  },
  {
    id: 'DQ-04',
    name: 'Approved DPR Rollup Guardrail',
    type: 'COMPLETENESS',
    targetTable: 'dpr_headers',
    targetColumn: 'status',
    description: 'Draft DPRs are excluded from executive progress KPI rollups.',
    threshold: '0 Unapproved Rollups',
    status: 'WARNING',
    scannedRows: 1240,
    violations: 14,
    severity: 'MEDIUM',
    resolution: 'Isolate unapproved draft DPRs until manager sign-off.',
  },
  {
    id: 'DQ-05',
    name: 'Temporal Sequence Consistency',
    type: 'TEMPORAL_CONSISTENCY',
    targetTable: 'activities',
    targetColumn: 'planned_start_date',
    description: 'Planned End Date must always be >= Planned Start Date.',
    threshold: '0 Inversions',
    status: 'PASSED',
    scannedRows: 620,
    violations: 0,
    severity: 'CRITICAL',
    resolution: 'Form validation prevents end date earlier than start date.',
  },
  {
    id: 'DQ-06',
    name: 'Cost & Ledger Reconciliation',
    type: 'FINANCIAL_RECONCILIATION',
    targetTable: 'cost_transactions',
    targetColumn: 'amount',
    description: 'Ensures cost transactions match verified ledger postings.',
    threshold: 'Variance < 0.01%',
    status: 'PASSED',
    scannedRows: 3410,
    violations: 0,
    severity: 'HIGH',
    resolution: 'Run nightly double-entry ledger reconciliation.',
  },
];

const STATUS_TONE = {
  PASSED: 'success',
  WARNING: 'warning',
  FAILED: 'danger',
};

export function AnalyticsDataQualityModule() {
  const pushToast = useToastStore((s) => s.push);
  const [isRunningAudit, setIsRunningAudit] = useState(false);
  const [selectedRuleType, setSelectedRuleType] = useState('ALL');
  const [selectedRule, setSelectedRule] = useState(null);

  const filteredRules = useMemo(
    () => RULES_DATA.filter((r) => selectedRuleType === 'ALL' || r.type === selectedRuleType),
    [selectedRuleType]
  );

  const stats = useMemo(() => {
    const totalScanned = RULES_DATA.reduce((acc, r) => acc + r.scannedRows, 0);
    const passedRules = RULES_DATA.filter((r) => r.status === 'PASSED').length;
    const warningRules = RULES_DATA.filter((r) => r.status === 'WARNING').length;
    const totalRules = RULES_DATA.length;
    const healthScore = ((passedRules / totalRules) * 100).toFixed(1);
    return { totalScanned, passedRules, warningRules, totalRules, healthScore };
  }, []);

  const handleRunAudit = () => {
    setIsRunningAudit(true);
    setTimeout(() => {
      setIsRunningAudit(false);
      pushToast(`Data quality audit complete (${stats.passedRules}/${stats.totalRules} passed).`, 'success');
    }, 900);
  };

  const columns = [
    {
      key: 'name',
      header: 'Validation Rule',
      render: (rule) => (
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-[11px] font-semibold text-brand-700 bg-brand-50 px-2 py-0.5 rounded border border-brand-200 shrink-0">
            {rule.id}
          </span>
          <span className="font-semibold text-xs text-ink-900">{rule.name}</span>
        </div>
      ),
    },
    {
      key: 'target',
      header: 'Target Column',
      render: (rule) => (
        <code className="text-[11px] text-ink-700 bg-surface-subtle px-2 py-0.5 rounded font-mono border border-surface-border">
          {rule.targetTable}.{rule.targetColumn}
        </code>
      ),
    },
    {
      key: 'violations',
      header: 'Check Result',
      render: (rule) => (
        <span className={`text-xs font-medium ${rule.violations > 0 ? 'text-amber-700 font-semibold' : 'text-ink-600'}`}>
          {rule.violations > 0 ? `${rule.violations} isolated` : `${rule.scannedRows.toLocaleString()} clean`}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (rule) => <StatusPill status={rule.status} tone={STATUS_TONE[rule.status] || 'neutral'} />,
    },
    {
      key: 'actions',
      header: 'Spec',
      className: 'text-right',
      render: (rule) => (
        <Button size="xs" variant="outline" onClick={() => setSelectedRule(rule)} className="text-xs">
          <Eye className="mr-1 h-3.5 w-3.5 text-brand-600" /> View
        </Button>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      {/* 4 Clean Data Quality KPI Cards */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="rounded-xl border border-surface-border bg-surface-card p-4 shadow-2xs">
          <div className="flex items-center justify-between text-ink-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Data Health</span>
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-ink-900">{stats.healthScore}%</span>
            <span className="text-[11px] text-emerald-700 font-medium">Passing</span>
          </div>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface-card p-4 shadow-2xs">
          <div className="flex items-center justify-between text-ink-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Active Rules</span>
            <CheckCircle2 className="h-4 w-4 text-brand-600" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-ink-900">{stats.totalRules}</span>
            <span className="text-[11px] text-ink-500">{stats.passedRules} verified</span>
          </div>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface-card p-4 shadow-2xs">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">Records Scanned</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-ink-900">{stats.totalScanned.toLocaleString()}</span>
            <span className="text-[11px] text-ink-500">Rows</span>
          </div>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface-card p-4 shadow-2xs">
          <div className="flex items-center justify-between text-ink-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Open Warnings</span>
            <AlertTriangle className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-ink-900">{stats.warningRules}</span>
            <span className="text-[11px] text-amber-700 font-medium">14 drafts isolated</span>
          </div>
        </div>
      </div>

      {/* Filter & Rules Table */}
      <div className="flex flex-col gap-3 rounded-xl border border-surface-border bg-surface-card p-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-surface-border pb-3">
          <select
            value={selectedRuleType}
            onChange={(e) => setSelectedRuleType(e.target.value)}
            className="rounded-lg border border-surface-border bg-white px-2.5 py-1.5 text-xs text-ink-700 outline-none"
          >
            <option value="ALL">All Rule Types</option>
            <option value="RANGE_SANITY">Range Sanity</option>
            <option value="FOREIGN_KEY_INTEGRITY">Foreign Key Integrity</option>
            <option value="COMPLETENESS">Completeness</option>
            <option value="TEMPORAL_CONSISTENCY">Temporal Consistency</option>
            <option value="FINANCIAL_RECONCILIATION">Financial Reconciliation</option>
          </select>

          <Button size="sm" variant="outline" onClick={handleRunAudit} disabled={isRunningAudit} className="text-xs">
            <Play className={`mr-1.5 h-3.5 w-3.5 text-brand-600 ${isRunningAudit ? 'animate-spin' : ''}`} />
            {isRunningAudit ? 'Running Audit...' : 'Run Audit'}
          </Button>
        </div>

        <Table columns={columns} data={filteredRules} rowKey={(rule) => rule.id} />
      </div>

      {selectedRule && (
        <Modal
          open={Boolean(selectedRule)}
          onClose={() => setSelectedRule(null)}
          title={`${selectedRule.id} — ${selectedRule.name}`}
          size="md"
        >
          <div className="flex flex-col gap-4 text-xs text-ink-800">
            <div className="flex items-center justify-between border-b border-surface-border pb-3">
              <span className="font-mono text-xs font-bold text-brand-700 bg-brand-50 px-2 py-0.5 rounded border border-brand-200">
                {selectedRule.id}
              </span>
              <StatusPill status={selectedRule.status} tone={STATUS_TONE[selectedRule.status] || 'neutral'} />
            </div>

            <p className="rounded-lg bg-surface-subtle p-3 text-ink-700">{selectedRule.description}</p>

            <div className="grid grid-cols-2 gap-3 text-[11px]">
              <div className="rounded-lg bg-surface-subtle p-2.5 border border-surface-border">
                <span className="font-semibold text-ink-900 block">Target Column</span>
                <code className="font-mono text-brand-700">
                  {selectedRule.targetTable}.{selectedRule.targetColumn}
                </code>
              </div>
              <div className="rounded-lg bg-surface-subtle p-2.5 border border-surface-border">
                <span className="font-semibold text-ink-900 block">Threshold</span>
                <span className="text-ink-700">{selectedRule.threshold}</span>
              </div>
            </div>

            <div className="rounded-lg border border-surface-border bg-surface-subtle p-3">
              <div className="font-semibold text-ink-900 text-xs mb-1">Remediation Rule</div>
              <p className="text-ink-700 text-[11px]">{selectedRule.resolution}</p>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
