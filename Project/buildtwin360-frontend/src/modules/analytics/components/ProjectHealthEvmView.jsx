import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Activity, DollarSign, Layers, Plus, RefreshCw, ShieldCheck } from 'lucide-react';
import { Button, Input, Modal, StatusPill, Table } from '@/design-system';
import { useToastStore } from '@/design-system/components/Toast/Toast';
import { ROLES } from '@/constants/roles';
import { useHasRole } from '@/context/authStore';
import { costAnalyticsApi } from '@/modules/cost-control/api/costControlApi';
import { projectsApi } from '@/modules/projects/api/projectsApi';
import { reportsApi } from '@/modules/reports/api/reportsApi';
import { analyticsApi } from '../api/analyticsApi';
import {
  buildPortfolioHealthSummary,
  cleanHealthIndexValue,
  formatCurrencyCompact,
} from '../utils/projectHealthTelemetry';

export function ProjectHealthEvmView() {
  const [isOpen, setIsOpen] = useState(false);
  const queryClient = useQueryClient();
  const pushToast = useToastStore((state) => state.push);

  const canManage = useHasRole(
    ROLES.DATA_ANALYST,
    ROLES.DIRECTOR,
    ROLES.PROJECT_MANAGER,
    ROLES.ADMIN
  );

  const form = useForm({
    defaultValues: {
      project: '',
      healthIndex: '85.0 / 100',
      delayRisk: '20.0 (Low Risk)',
      forecastCompletion: 'Dec 31, 2026',
    },
  });

  const { data: projects = [], isLoading: isLoadingProjects } = useQuery({
    queryKey: ['projects-list'],
    queryFn: () => projectsApi.list({ size: 50 }),
    staleTime: 1000 * 60 * 5,
  });

  const projectIdsKey = useMemo(
    () => projects.map((p) => p.id).join(','),
    [projects]
  );

  const {
    data: portfolioSnapshots,
    isLoading: isLoadingSnapshots,
    isFetching: isFetchingSnapshots,
    refetch: refetchSnapshots,
  } = useQuery({
    queryKey: ['portfolio-health-evm', projectIdsKey],
    enabled: projects.length > 0,
    queryFn: async () => {
      const analyticsByProject = {};
      const evmByProject = {};

      await Promise.all(
        projects.map(async (proj) => {
          const id = Number(proj.id);
          const [agg, evm] = await Promise.all([
            reportsApi.getAnalyticsAggregation(id).catch(() => null),
            costAnalyticsApi.evm(id).catch(() => null),
          ]);
          if (agg) analyticsByProject[id] = agg;
          if (evm) evmByProject[id] = evm;
        })
      );

      return { analyticsByProject, evmByProject };
    },
  });

  const { data: customEntries = [], isLoading: isLoadingCustom } = useQuery({
    queryKey: ['analytics'],
    queryFn: () => analyticsApi.list(),
  });

  const createMutation = useMutation({
    mutationFn: (payload) => analyticsApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      pushToast('Portfolio KPI entry added.', 'success');
      setIsOpen(false);
      form.reset();
    },
    onError: (err) => {
      pushToast(err?.message || 'Failed to add portfolio KPI entry.', 'error');
    },
  });

  const portfolio = useMemo(
    () =>
      buildPortfolioHealthSummary({
        projects,
        analyticsByProject: portfolioSnapshots?.analyticsByProject || {},
        evmByProject: portfolioSnapshots?.evmByProject || {},
        customEntries,
      }),
    [projects, portfolioSnapshots, customEntries]
  );

  const columns = [
    {
      key: 'projectName',
      header: 'Project',
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-[11px] font-semibold text-brand-700 bg-brand-50 px-2 py-0.5 rounded border border-brand-200 shrink-0">
            {row.code}
          </span>
          <span className="font-semibold text-xs text-ink-900">{row.projectName}</span>
        </div>
      ),
    },
    {
      key: 'healthLabel',
      header: 'Composite Health Index',
      render: (row) => (
        <span
          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${
            row.isHealthy ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
          }`}
        >
          {row.healthLabel}
        </span>
      ),
    },
    {
      key: 'cpi',
      header: 'CPI (Cost)',
      render: (row) => (
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-semibold text-ink-900">
            {Number(row.cpi).toFixed(2)}
          </span>
          <StatusPill status={row.budgetHealth} />
        </div>
      ),
    },
    {
      key: 'spi',
      header: 'SPI (Schedule)',
      render: (row) => (
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-semibold text-ink-900">
            {Number(row.spi).toFixed(2)}
          </span>
          <StatusPill status={row.scheduleHealth} />
        </div>
      ),
    },
    {
      key: 'evm',
      header: 'Earned / Actual',
      render: (row) =>
        row.isCustom ? (
          <span className="text-xs text-ink-600">{row.progressPct}</span>
        ) : (
          <span className="font-mono text-xs text-ink-700">
            {formatCurrencyCompact(row.earnedValue)} / {formatCurrencyCompact(row.actualCost)}
          </span>
        ),
    },
    {
      key: 'overallStatus',
      header: 'Status',
      render: (row) => <StatusPill status={row.overallStatus} />,
    },
  ];

  function handleSubmit(values) {
    createMutation.mutate({
      project: values.project,
      healthIndex: cleanHealthIndexValue(values.healthIndex).label,
      delayRisk: values.delayRisk,
      forecastCompletion: values.forecastCompletion,
    });
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Clean Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-surface-border bg-surface-card px-4 py-3 shadow-2xs">
        <div className="flex items-center gap-2.5">
          <Layers className="h-4 w-4 text-brand-600" />
          <span className="text-xs font-semibold text-ink-800">
            Portfolio Overview ({portfolio.rows.length} {portfolio.rows.length === 1 ? 'Project' : 'Projects'})
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              refetchSnapshots();
              pushToast('EVM & health metrics refreshed.', 'success');
            }}
            disabled={isFetchingSnapshots}
            className="text-xs"
          >
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${isFetchingSnapshots ? 'animate-spin' : ''}`} />
            Refresh
          </Button>

          {canManage && (
            <Button size="sm" onClick={() => setIsOpen(true)} className="text-xs font-semibold">
              <Plus className="mr-1.5 h-4 w-4" /> Add KPI Entry
            </Button>
          )}
        </div>
      </div>

      {/* 4 Essential Portfolio EVM & Health Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-surface-border bg-surface-card p-4 shadow-2xs">
          <div className="flex items-center justify-between text-ink-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Avg Health Score</span>
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-bold text-ink-900">{portfolio.avgHealth}</span>
              <span className="text-xs text-ink-400">/ 100</span>
            </div>
            <span className="text-[11px] font-medium text-ink-500">
              {portfolio.avgHealth >= 80 ? 'Optimal' : 'Good'}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface-card p-4 shadow-2xs">
          <div className="flex items-center justify-between text-ink-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Portfolio CPI</span>
            <DollarSign className="h-4 w-4 text-brand-600" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold text-ink-900">{portfolio.avgCpi.toFixed(2)}</span>
            <span className="text-[11px] text-ink-500">
              {portfolio.avgCpi >= 1 ? 'Within budget' : 'Cost overrun'}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface-card p-4 shadow-2xs">
          <div className="flex items-center justify-between text-ink-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Portfolio SPI</span>
            <Activity className="h-4 w-4 text-brand-600" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold text-ink-900">{portfolio.avgSpi.toFixed(2)}</span>
            <span className="text-[11px] text-ink-500">
              {portfolio.avgSpi >= 0.95 ? 'On schedule' : 'Schedule lag'}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface-card p-4 shadow-2xs">
          <div className="flex items-center justify-between text-ink-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Earned vs Actual</span>
            <DollarSign className="h-4 w-4 text-ink-400" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-lg font-bold text-ink-900">
              {formatCurrencyCompact(portfolio.totalEarnedValue)}
            </span>
            <span className="text-[11px] text-ink-500">
              AC: {formatCurrencyCompact(portfolio.totalActualCost)}
            </span>
          </div>
        </div>
      </div>

      {/* Portfolio Health & EVM Register */}
      <Table
        columns={columns}
        data={portfolio.rows}
        rowKey={(row) => row.id}
        isLoading={isLoadingProjects || isLoadingSnapshots || isLoadingCustom}
        emptyMessage="No project health or EVM records available."
      />

      {/* Add Custom KPI Entry Modal */}
      <Modal
        open={isOpen}
        onClose={() => setIsOpen(false)}
        title="Add Portfolio KPI Entry"
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setIsOpen(false)}>
              Cancel
            </Button>
            <Button onClick={form.handleSubmit(handleSubmit)} isLoading={createMutation.isPending}>
              Add Entry
            </Button>
          </>
        }
      >
        <form className="flex flex-col gap-4 text-xs" onSubmit={form.handleSubmit(handleSubmit)}>
          <Input
            label="Project Name *"
            placeholder="e.g. PRJ-003 Guindy Tech Park"
            {...form.register('project', { required: 'Project name is required' })}
            error={form.formState.errors.project?.message}
          />
          <Input
            label="Composite Health Index *"
            placeholder="e.g. 88.5 / 100"
            {...form.register('healthIndex', { required: 'Health index is required' })}
            error={form.formState.errors.healthIndex?.message}
          />
          <Input
            label="Delay Risk Score *"
            placeholder="e.g. 24.0 (Low Risk)"
            {...form.register('delayRisk', { required: 'Delay risk score is required' })}
            error={form.formState.errors.delayRisk?.message}
          />
          <Input
            label="Forecast Completion *"
            placeholder="e.g. Nov 15, 2026"
            {...form.register('forecastCompletion', { required: 'Forecast completion is required' })}
            error={form.formState.errors.forecastCompletion?.message}
          />
        </form>
      </Modal>
    </div>
  );
}

