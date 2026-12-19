import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Button, StatusPill, Table } from '@/design-system';
import { useToastStore } from '@/design-system/components/Toast/Toast';
import { issuesRisksApi } from '@/modules/issues-risks/api/issuesRisksApi';
import { projectsApi } from '@/modules/projects/api/projectsApi';
import { reportsApi } from '@/modules/reports/api/reportsApi';
import { wbsScheduleApi } from '@/modules/wbs-schedule/api/wbsScheduleApi';
import { buildDelayRiskTelemetry, formatDisplayDate } from '../utils/delayRiskTelemetry';

export function DelayRiskForecastView({ onNavigateToQuality }) {
  const pushToast = useToastStore((state) => state.push);

  const [selectedProjectId, setSelectedProjectId] = useState(1);
  const [filterMode, setFilterMode] = useState('ALL'); // 'ALL' | 'AT_RISK'

  const { data: projects = [] } = useQuery({
    queryKey: ['projects-list'],
    queryFn: () => projectsApi.list({ size: 50 }),
    staleTime: 1000 * 60 * 5,
  });

  const activeProject = useMemo(() => {
    if (!Array.isArray(projects) || projects.length === 0) return null;
    return projects.find((p) => Number(p.id) === Number(selectedProjectId)) || projects[0];
  }, [projects, selectedProjectId]);

  const projectId = Number(activeProject?.id || selectedProjectId || 1);

  const { data: analytics, refetch: refetchAnalytics, isFetching: isFetchingAnalytics } = useQuery({
    queryKey: ['delay-forecast-analytics', projectId],
    queryFn: () => reportsApi.getAnalyticsAggregation(projectId),
    enabled: Boolean(projectId),
  });

  const { data: workPackages = [], refetch: refetchWbs, isLoading: isLoadingWbs } = useQuery({
    queryKey: ['delay-forecast-wbs', projectId],
    queryFn: () => wbsScheduleApi.list(projectId),
    enabled: Boolean(projectId),
  });

  const { data: projectIssues = [], refetch: refetchIssues } = useQuery({
    queryKey: ['delay-forecast-issues', projectId],
    queryFn: () => issuesRisksApi.getIssuesByProject(projectId).catch(() => []),
    enabled: Boolean(projectId),
  });

  const scopedWorkPackages = useMemo(
    () => (workPackages || []).filter((w) => !w.projectId || Number(w.projectId) === projectId),
    [workPackages, projectId]
  );

  const telemetry = useMemo(
    () =>
      buildDelayRiskTelemetry({
        project: activeProject,
        analytics,
        packages: scopedWorkPackages,
        issues: projectIssues,
      }),
    [activeProject, analytics, scopedWorkPackages, projectIssues]
  );

  const displayedRows = useMemo(() => {
    if (filterMode === 'AT_RISK') {
      return telemetry.rows.filter((r) => r.isAtRisk);
    }
    return telemetry.rows;
  }, [telemetry.rows, filterMode]);

  const handleRefresh = async () => {
    await Promise.all([refetchAnalytics(), refetchWbs(), refetchIssues()]);
    pushToast('Schedule forecast telemetry updated.', 'success');
  };

  const columns = [
    {
      key: 'name',
      header: 'Work Package',
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-[11px] font-semibold text-brand-700 bg-brand-50 px-2 py-0.5 rounded border border-brand-200 shrink-0">
            {row.code}
          </span>
          <div className="min-w-0">
            <div className="font-semibold text-xs text-ink-900 truncate">{row.name}</div>
            {row.contractor && <div className="text-[11px] text-ink-500 truncate">{row.contractor}</div>}
          </div>
        </div>
      ),
    },
    {
      key: 'plannedDate',
      header: 'Target Date',
      render: (row) => (
        <span className="font-mono text-xs text-ink-600">{formatDisplayDate(row.plannedDate)}</span>
      ),
    },
    {
      key: 'varianceDays',
      header: 'Forecast Variance',
      render: (row) => (
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
            row.varianceDays > 0
              ? 'bg-rose-50 text-rose-700 border border-rose-200'
              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
          }`}
        >
          {row.varianceDays > 0 ? `+${row.varianceDays}d Slip` : 'On Schedule'}
        </span>
      ),
    },
    {
      key: 'progress',
      header: 'Progress',
      render: (row) => (
        <div className="flex items-center gap-2 min-w-[110px]">
          <div className="h-1.5 flex-1 rounded-full bg-surface-subtle overflow-hidden border border-surface-border/50">
            <div
              className={`h-full rounded-full ${
                row.progress === 100
                  ? 'bg-emerald-500'
                  : row.isAtRisk
                  ? 'bg-amber-500'
                  : 'bg-brand-600'
              }`}
              style={{ width: `${row.progress}%` }}
            />
          </div>
          <span className="font-mono text-[11px] font-semibold text-ink-700 w-8 text-right">
            {row.progress}%
          </span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusPill status={row.status} />,
    },
  ];

  const riskBadgeStyle =
    telemetry.riskScore >= 65
      ? 'bg-rose-50 text-rose-700 border-rose-200'
      : telemetry.riskScore >= 35
      ? 'bg-amber-50 text-amber-800 border-amber-200'
      : 'bg-emerald-50 text-emerald-700 border-emerald-200';

  return (
    <div className="flex flex-col gap-5">
      {/* Clean Project & Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-surface-border bg-surface-card px-4 py-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-brand-600" />
            <select
              value={projectId}
              onChange={(e) => setSelectedProjectId(Number(e.target.value))}
              className="rounded-lg border border-surface-border bg-white px-3 py-1.5 text-xs font-semibold text-ink-900 focus:outline-none focus:ring-2 focus:ring-brand-400 cursor-pointer"
              aria-label="Select Project"
            >
              {projects.length > 0 ? (
                projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} {p.code ? `(${p.code})` : ''}
                  </option>
                ))
              ) : (
                <option value={1}>Ashok Grandeur - Padur, Chennai (PADUR-AG-01)</option>
              )}
            </select>
          </div>

          <StatusPill status={telemetry.scheduleStatus} />
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={handleRefresh}
            disabled={isFetchingAnalytics}
            className="text-xs"
          >
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${isFetchingAnalytics ? 'animate-spin' : ''}`} />
            Refresh
          </Button>

          {onNavigateToQuality && (
            <Button
              size="sm"
              variant="outline"
              onClick={onNavigateToQuality}
              className="text-xs font-semibold"
            >
              <ShieldAlert className="mr-1.5 h-3.5 w-3.5 text-brand-600" />
              Quality &amp; NCRs
            </Button>
          )}
        </div>
      </div>

      {/* 4 Essential KPI Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-surface-border bg-surface-card p-4 shadow-2xs">
          <div className="flex items-center justify-between text-ink-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Delay Risk Score</span>
            <AlertTriangle className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-bold text-ink-900">{telemetry.riskScore}</span>
              <span className="text-xs text-ink-400">/ 100</span>
            </div>
            <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${riskBadgeStyle}`}>
              {telemetry.riskTier}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface-card p-4 shadow-2xs">
          <div className="flex items-center justify-between text-ink-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Schedule Index (SPI)</span>
            <Activity className="h-4 w-4 text-brand-600" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold text-ink-900">{telemetry.spi.toFixed(2)}</span>
            <span className="text-[11px] font-medium text-ink-500">
              {telemetry.spi >= 0.95 ? 'On baseline' : 'Behind baseline'}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface-card p-4 shadow-2xs">
          <div className="flex items-center justify-between text-ink-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Forecast Handover</span>
            <Calendar className="h-4 w-4 text-brand-600" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-lg font-bold text-ink-900">
              {formatDisplayDate(telemetry.forecastHandover || telemetry.plannedHandover)}
            </span>
            <span
              className={`text-[11px] font-semibold ${
                telemetry.estimatedSlipDays > 0 ? 'text-rose-600' : 'text-emerald-600'
              }`}
            >
              {telemetry.estimatedSlipDays > 0 ? `+${telemetry.estimatedSlipDays}d` : 'On Target'}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface-card p-4 shadow-2xs">
          <div className="flex items-center justify-between text-ink-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Active Blockers</span>
            <TrendingUp className="h-4 w-4 text-ink-500" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold text-ink-900">{telemetry.activeBlockersCount}</span>
            <span className="text-[11px] text-ink-500">
              {telemetry.delayedCount > 0 ? `${telemetry.delayedCount} overdue WBS` : 'No overdue WBS'}
            </span>
          </div>
        </div>
      </div>

      {/* Trajectory Chart & Primary Risk Drivers */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-xl border border-surface-border bg-surface-card p-5 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-surface-border pb-3">
            <h3 className="text-sm font-bold text-ink-900">Progress &amp; Forecast Trajectory</h3>
            <div className="flex items-center gap-3 text-[11px] font-medium text-ink-600">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-blue-500" />
                Planned
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Actual
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-rose-500" />
                Forecast
              </span>
            </div>
          </div>

          <div className="h-60 w-full pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={telemetry.curveData} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  domain={[0, 100]}
                  ticks={[0, 25, 50, 75, 100]}
                  unit="%"
                />
                <Tooltip
                  formatter={(val, name) => [
                    `${val}%`,
                    name === 'planned' ? 'Planned' : name === 'actual' ? 'Actual' : 'Forecast',
                  ]}
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    color: '#fff',
                    fontSize: '11px',
                  }}
                />
                <Line type="monotone" dataKey="planned" stroke="#3b82f6" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="actual" stroke="#10b981" strokeWidth={2.5} dot={{ r: 3.5, fill: '#10b981' }} />
                <Line
                  type="monotone"
                  dataKey="forecast"
                  stroke="#f43f5e"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={{ r: 2.5, fill: '#f43f5e' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-surface-border bg-surface-card p-5 shadow-2xs flex flex-col">
          <div className="flex items-center justify-between border-b border-surface-border pb-3">
            <h3 className="text-sm font-bold text-ink-900">Primary Risk Drivers</h3>
            <span className="text-[11px] font-medium text-ink-500">
              {telemetry.openIssuesCount + telemetry.delayedCount} Signals
            </span>
          </div>

          {telemetry.drivers.length > 0 ? (
            <div className="mt-4 flex flex-col gap-3">
              {telemetry.drivers.map((driver) => (
                <div
                  key={driver.label}
                  className="flex flex-col gap-2 rounded-lg border border-surface-border/70 bg-surface-subtle/50 p-3"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-ink-800">{driver.label}</span>
                    <span className="font-mono text-[11px] font-semibold text-ink-600">
                      {driver.count} ({driver.share}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white overflow-hidden border border-surface-border/40">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${driver.share}%`, backgroundColor: driver.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">
              <CheckCircle2 className="h-8 w-8 text-emerald-500 mb-2" />
              <p className="text-xs font-semibold text-ink-800">No Active Schedule Risk Drivers</p>
              <p className="text-[11px] text-ink-500 mt-0.5">All tracked project signals are currently within baseline.</p>
            </div>
          )}
        </div>
      </div>

      {/* Work Package Schedule Forecast Table */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-ink-900">Work Package Forecast</h3>

          <div className="flex items-center gap-1 rounded-lg border border-surface-border bg-surface-card p-0.5">
            <button
              type="button"
              onClick={() => setFilterMode('ALL')}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                filterMode === 'ALL'
                  ? 'bg-brand-600 text-white'
                  : 'text-ink-600 hover:bg-surface-subtle'
              }`}
            >
              All ({telemetry.rows.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('AT_RISK')}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                filterMode === 'AT_RISK'
                  ? 'bg-brand-600 text-white'
                  : 'text-ink-600 hover:bg-surface-subtle'
              }`}
            >
              At Risk ({telemetry.delayedCount})
            </button>
          </div>
        </div>

        <Table
          columns={columns}
          data={displayedRows}
          rowKey={(row) => row.id}
          isLoading={isLoadingWbs}
          emptyMessage={
            filterMode === 'AT_RISK'
              ? 'No delayed or at-risk work packages for this project.'
              : 'No work packages scheduled for this project yet.'
          }
        />
      </div>
    </div>
  );
}
