import { useEffect, useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import {
  Activity,
  Calendar,
  Download,
  Eye,
  FilterX,
  History,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  Table,
  Button,
  Modal,
  Input,
  Textarea,
  Select,
  StatCard,
  StatusPill,
  Pagination,
} from '@/design-system';
import { ModulePageHeading } from '@/design-system/components/ModulePageHeading/ModulePageHeading';
import { useToastStore } from '@/design-system/components/Toast/Toast';
import { useAuthStore, useHasRole } from '@/context/authStore';
import { ROLES } from '@/constants/roles';
import { auditApi } from '../api/auditApi';

function formatDateTime(value) {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function resolveActionTone(action = '') {
  const upper = String(action).toUpperCase();
  if (upper.includes('DELETE') || upper.includes('REJECT') || upper.includes('FAIL') || upper.includes('BLOCK')) {
    return 'danger';
  }
  if (upper.includes('APPROVE') || upper.includes('CREATE') || upper.includes('VERIFY') || upper.includes('COMPLETE')) {
    return 'success';
  }
  if (upper.includes('RAISE') || upper.includes('WARN') || upper.includes('AUDIT') || upper.includes('ESCALAT')) {
    return 'warning';
  }
  if (upper.includes('UPDATE') || upper.includes('UPLOAD') || upper.includes('SUBMIT') || upper.includes('LOGIN')) {
    return 'info';
  }
  return 'neutral';
}

export function AuditListPage() {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((state) => state.push);
  const currentUser = useAuthStore((state) => state.user);
  const canAddLog = useHasRole(ROLES.AUDITOR, ROLES.ADMIN, ROLES.DIRECTOR, ROLES.PROJECT_MANAGER);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedLogId, setSelectedLogId] = useState(null);

  // Filter & pagination state (UI page is 1-based; Spring Boot page is 0-based)
  const [keywordInput, setKeywordInput] = useState('');
  const [keyword, setKeyword] = useState('');
  const [usernameFilter, setUsernameFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [entityFilter, setEntityFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [direction, setDirection] = useState('DESC');
  const [pageSize, setPageSize] = useState(20);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setKeyword(keywordInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [keywordInput]);

  const searchParams = useMemo(
    () => ({
      keyword: keyword || undefined,
      username: usernameFilter.trim() || undefined,
      action: actionFilter || undefined,
      entityType: entityFilter || undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      page: page - 1,
      size: pageSize,
      sortBy: 'createdAt',
      direction,
    }),
    [keyword, usernameFilter, actionFilter, entityFilter, startDate, endDate, page, pageSize, direction]
  );

  const {
    data: pageData,
    isLoading,
    isFetching,
    error: listError,
    refetch: refetchLogs,
  } = useQuery({
    queryKey: ['audit-logs', searchParams],
    queryFn: () => auditApi.search(searchParams),
    placeholderData: (prev) => prev,
  });

  const {
    data: statsData,
    refetch: refetchStats,
  } = useQuery({
    queryKey: ['audit-stats'],
    queryFn: () => auditApi.getStats(),
  });

  const {
    data: detailLog,
    isLoading: isDetailLoading,
  } = useQuery({
    queryKey: ['audit-log-detail', selectedLogId],
    queryFn: () => auditApi.getById(selectedLogId),
    enabled: Boolean(selectedLogId),
  });

  const {
    data: entityHistory,
    isLoading: isHistoryLoading,
  } = useQuery({
    queryKey: ['audit-entity-history', detailLog?.entityType, detailLog?.entityId],
    queryFn: () => auditApi.getByEntity(detailLog.entityType, detailLog.entityId, { page: 0, size: 10 }),
    enabled: Boolean(detailLog?.entityType && detailLog?.entityId),
  });

  const form = useForm({
    defaultValues: {
      action: 'SITE_AUDIT',
      entityType: 'PROJECT',
      entityId: '',
      username: currentUser?.username || 'admin',
      details: '',
    },
  });

  useEffect(() => {
    if (isCreateOpen && currentUser?.username) {
      form.setValue('username', currentUser.username);
    }
  }, [isCreateOpen, currentUser?.username, form]);

  const createMutation = useMutation({
    mutationFn: (payload) => auditApi.createLog(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
      queryClient.invalidateQueries({ queryKey: ['audit-stats'] });
      pushToast('Audit log event persisted to backend.', 'success');
      setIsCreateOpen(false);
      setPage(1);
      form.reset({
        action: 'SITE_AUDIT',
        entityType: 'PROJECT',
        entityId: '',
        username: currentUser?.username || 'admin',
        details: '',
      });
    },
    onError: (err) => {
      pushToast(err?.message || 'Failed to record audit event.', 'error');
    },
  });

  const actionOptions = useMemo(() => {
    const keys = new Set([
      ...Object.keys(statsData?.topActions || {}),
      'LOGIN',
      'CREATE_PROJECT',
      'APPROVE_DPR',
      'CREATE_PO',
      'RAISE_NCR',
      'SITE_AUDIT',
    ]);
    return Array.from(keys)
      .sort()
      .map((a) => ({ value: a, label: a.replace(/_/g, ' ') }));
  }, [statsData?.topActions]);

  const entityOptions = useMemo(() => {
    const keys = new Set([
      ...Object.keys(statsData?.topEntities || {}),
      'USER',
      'PROJECT',
      'WBS_ACTIVITY',
      'DPR',
      'MATERIAL',
      'PURCHASE_ORDER',
      'QUALITY_ISSUE',
      'DOCUMENT',
    ]);
    return Array.from(keys)
      .sort()
      .map((e) => ({ value: e, label: e.replace(/_/g, ' ') }));
  }, [statsData?.topEntities]);

  const hasActiveFilters = Boolean(
    keywordInput || usernameFilter || actionFilter || entityFilter || startDate || endDate
  );

  function clearFilters() {
    setKeywordInput('');
    setKeyword('');
    setUsernameFilter('');
    setActionFilter('');
    setEntityFilter('');
    setStartDate('');
    setEndDate('');
    setDirection('DESC');
    setPage(1);
  }

  function handleExportCsv() {
    const rows = pageData?.content || [];
    if (!rows.length) {
      pushToast('No audit records on this page to export.', 'warning');
      return;
    }
    const headers = ['ID', 'Username', 'Action', 'Entity Type', 'Entity ID', 'Details', 'IP Address', 'Created At'];
    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const csvLines = [
      headers.join(','),
      ...rows.map((r) =>
        [r.id, r.username, r.action, r.entityType, r.entityId ?? '', r.details ?? '', r.ipAddress ?? '', r.createdAt ?? '']
          .map(escapeCsv)
          .join(',')
      ),
    ];
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `buildtwin-audit-logs-page-${page}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function handleSubmit(values) {
    createMutation.mutate({
      action: values.action.trim(),
      entityType: values.entityType.trim(),
      entityId: values.entityId?.trim() || null,
      username: values.username?.trim() || currentUser?.username || undefined,
      details: values.details.trim(),
    });
  }

  const columns = [
    {
      key: 'id',
      header: 'ID',
      render: (row) => <span className="font-mono text-xs text-ink-500">#{row.id}</span>,
    },
    {
      key: 'username',
      header: 'User',
      render: (row) => (
        <div className="flex flex-col">
          <span className="font-medium text-ink-900">{row.username}</span>
          {row.ipAddress && <span className="text-[11px] font-mono text-ink-400">{row.ipAddress}</span>}
        </div>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      render: (row) => (
        <StatusPill tone={resolveActionTone(row.action)} className="font-mono text-[11px] uppercase">
          {String(row.action || '').replace(/_/g, ' ')}
        </StatusPill>
      ),
    },
    {
      key: 'entityType',
      header: 'Entity Target',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <span className="font-medium text-ink-800">{row.entityType}</span>
          {row.entityId && (
            <span className="rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-[11px] text-ink-600 border border-surface-border">
              #{row.entityId}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'details',
      header: 'Details',
      render: (row) => (
        <span className="block max-w-[280px] truncate text-ink-600" title={row.details || ''}>
          {row.details || '—'}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Timestamp',
      render: (row) => (
        <span className="whitespace-nowrap font-mono text-xs text-ink-600">
          {formatDateTime(row.createdAt)}
        </span>
      ),
    },
    {
      key: 'inspect',
      header: 'Inspect',
      render: (row) => (
        <Button
          size="sm"
          variant="outline"
          onClick={(e) => {
            e.stopPropagation();
            setSelectedLogId(row.id);
          }}
        >
          <Eye className="h-3.5 w-3.5 mr-1" />
          View
        </Button>
      ),
    },
  ];

  const rows = pageData?.content ?? [];
  const totalElements = pageData?.totalElements ?? 0;
  const totalPages = pageData?.totalPages ?? 1;

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <ModulePageHeading title="Audit Trail & Logs">Audit Trail &amp; Compliance Logs</ModulePageHeading>
          <p className="text-xs sm:text-sm text-ink-500 mt-0.5">
            Live immutable audit history across users, approvals, procurement, and site operations
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              refetchLogs();
              refetchStats();
            }}
            disabled={isFetching}
          >
            <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button size="sm" variant="outline" onClick={handleExportCsv}>
            <Download className="h-3.5 w-3.5 mr-1.5" />
            Export CSV
          </Button>
          {canAddLog && (
            <Button size="sm" onClick={() => setIsCreateOpen(true)}>
              <Plus className="h-3.5 w-3.5 mr-1.5" />
              Record Event
            </Button>
          )}
        </div>
      </div>

      {/* Live Audit KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label="Total Audit Events"
          value={statsData?.totalLogs ?? totalElements ?? 0}
          delta={`${totalElements} matching`}
          icon={<History className="h-4 w-4" />}
        />
        <StatCard
          label="Events Today"
          value={statsData?.todayLogs ?? 0}
          delta="Since 00:00"
          deltaTone="success"
          icon={<Calendar className="h-4 w-4" />}
        />
        <StatCard
          label="Unique Actors"
          value={statsData?.uniqueUsersCount ?? 0}
          delta="Audited accounts"
          icon={<Users className="h-4 w-4" />}
        />
        <StatCard
          label="Audit Subsystem"
          value={statsData?.systemHealth || 'HEALTHY'}
          delta={statsData?.generatedAt ? `Synced ${formatDateTime(statsData.generatedAt)}` : 'Live PostgreSQL'}
          deltaTone={statsData?.systemHealth === 'HEALTHY' ? 'success' : 'warning'}
          icon={<ShieldCheck className="h-4 w-4" />}
        />
      </div>

      {/* Multi-Criteria Search & Filter Bar */}
      <div className="surface-panel p-3 sm:p-4 flex flex-col gap-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <div className="lg:col-span-2 relative">
            <Search className="h-4 w-4 text-ink-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={keywordInput}
              onChange={(e) => setKeywordInput(e.target.value)}
              placeholder="Search user, action, entity, or details..."
              className="h-9 w-full rounded border border-surface-border bg-surface-base pl-9 pr-3 text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-brand-400"
            />
          </div>

          <Input
            placeholder="Exact username (e.g. admin)"
            value={usernameFilter}
            onChange={(e) => {
              setUsernameFilter(e.target.value);
              setPage(1);
            }}
          />

          <Select
            value={actionFilter}
            placeholder="All Actions"
            options={actionOptions}
            onChange={(e) => {
              setActionFilter(e.target.value);
              setPage(1);
            }}
          />

          <Select
            value={entityFilter}
            placeholder="All Entity Types"
            options={entityOptions}
            onChange={(e) => {
              setEntityFilter(e.target.value);
              setPage(1);
            }}
          />

          <Select
            value={direction}
            options={[
              { value: 'DESC', label: 'Newest First' },
              { value: 'ASC', label: 'Oldest First' },
            ]}
            onChange={(e) => {
              setDirection(e.target.value);
              setPage(1);
            }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-surface-border/60">
          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-500">
            <span className="font-medium text-ink-700">Date Range:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              className="h-8 rounded border border-surface-border bg-surface-base px-2 text-xs text-ink-900"
            />
            <span>to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              className="h-8 rounded border border-surface-border bg-surface-base px-2 text-xs text-ink-900"
            />
            {hasActiveFilters && (
              <Button size="sm" variant="outline" onClick={clearFilters}>
                <FilterX className="h-3.5 w-3.5 mr-1" />
                Clear
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs text-ink-500">
            <span>Rows:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="h-8 rounded border border-surface-border bg-surface-base px-2 text-xs text-ink-900"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
            <span className="font-mono">
              Showing {rows.length} of {totalElements}
            </span>
          </div>
        </div>
      </div>

      {listError && (
        <div className="surface-panel border-status-danger/40 bg-red-50/70 p-3 flex items-center justify-between gap-3 text-sm text-status-danger">
          <span>{listError?.message || 'Unable to load audit logs from backend.'}</span>
          <Button size="sm" variant="outline" onClick={() => refetchLogs()}>
            Retry
          </Button>
        </div>
      )}

      {/* Paginated Audit Log Table */}
      <Table
        columns={columns}
        data={rows}
        rowKey={(row) => row.id}
        isLoading={isLoading}
        emptyMessage="No audit logs match the selected filters."
        onRowClick={(row) => setSelectedLogId(row.id)}
      />

      <Pagination page={page} totalPages={totalPages} onPageChange={(next) => setPage(next)} />

      {/* Record Manual Audit Event Modal */}
      <Modal
        open={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Record Audit Log Event"
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setIsCreateOpen(false)}>
              Cancel
            </Button>
            <Button onClick={form.handleSubmit(handleSubmit)} isLoading={createMutation.isPending}>
              Record Event
            </Button>
          </>
        }
      >
        <form className="flex flex-col gap-3.5" onSubmit={form.handleSubmit(handleSubmit)}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Action Code *"
              placeholder="e.g. SITE_AUDIT / APPROVE_DPR"
              {...form.register('action', { required: 'Action code is required' })}
              error={form.formState.errors.action?.message}
            />
            <Input
              label="Entity Type *"
              placeholder="e.g. PROJECT / DPR_HEADER"
              {...form.register('entityType', { required: 'Entity type is required' })}
              error={form.formState.errors.entityType?.message}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Entity ID (Optional)"
              placeholder="e.g. 105"
              {...form.register('entityId')}
            />
            <Input
              label="Actor Username"
              placeholder="Defaults to logged-in user"
              {...form.register('username')}
            />
          </div>

          <Textarea
            label="Audit Details / Observation *"
            rows={3}
            placeholder="Describe the compliance verification or administrative action..."
            {...form.register('details', { required: 'Audit details are required' })}
            error={form.formState.errors.details?.message}
          />
        </form>
      </Modal>

      {/* Audit Detail & Entity Lifecycle Modal */}
      <Modal
        open={Boolean(selectedLogId)}
        onClose={() => setSelectedLogId(null)}
        title={detailLog ? `Audit Event #${detailLog.id}` : 'Audit Event Details'}
        size="lg"
        footer={
          <Button variant="outline" onClick={() => setSelectedLogId(null)}>
            Close
          </Button>
        }
      >
        {isDetailLoading || !detailLog ? (
          <div className="py-8 text-center text-sm text-ink-500">Loading audit event details...</div>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-lg border border-surface-border bg-surface-subtle p-3 text-xs">
              <div>
                <div className="text-ink-500 font-semibold uppercase">Actor</div>
                <div className="mt-0.5 font-semibold text-ink-900">{detailLog.username}</div>
              </div>
              <div>
                <div className="text-ink-500 font-semibold uppercase">Action</div>
                <div className="mt-1">
                  <StatusPill tone={resolveActionTone(detailLog.action)}>
                    {String(detailLog.action || '').replace(/_/g, ' ')}
                  </StatusPill>
                </div>
              </div>
              <div>
                <div className="text-ink-500 font-semibold uppercase">Entity</div>
                <div className="mt-0.5 font-semibold text-ink-900">
                  {detailLog.entityType}
                  {detailLog.entityId ? ` #${detailLog.entityId}` : ''}
                </div>
              </div>
              <div>
                <div className="text-ink-500 font-semibold uppercase">IP Address</div>
                <div className="mt-0.5 font-mono text-ink-800">{detailLog.ipAddress || '—'}</div>
              </div>
              <div className="col-span-2">
                <div className="text-ink-500 font-semibold uppercase">Timestamp</div>
                <div className="mt-0.5 font-mono text-ink-800">{formatDateTime(detailLog.createdAt)}</div>
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold uppercase text-ink-500 mb-1">Details</div>
              <div className="rounded-lg border border-surface-border bg-surface-base p-3 text-sm text-ink-900">
                {detailLog.details || 'No additional details recorded.'}
              </div>
            </div>

            {detailLog.entityId && (
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase text-ink-500 mb-2">
                  <Activity className="h-3.5 w-3.5" />
                  <span>
                    Entity Lifecycle History ({detailLog.entityType} #{detailLog.entityId})
                  </span>
                </div>
                {isHistoryLoading ? (
                  <div className="text-xs text-ink-500">Loading entity history...</div>
                ) : (
                  <div className="max-h-48 overflow-y-auto rounded-lg border border-surface-border divide-y divide-surface-border">
                    {(entityHistory?.content || []).map((item) => (
                      <div key={item.id} className="px-3 py-2 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <span className="font-semibold text-ink-900">{item.username}</span>
                          <span className="mx-1.5 text-ink-400">·</span>
                          <span className="font-mono text-brand-700">{item.action}</span>
                          {item.details && (
                            <div className="truncate text-ink-500 mt-0.5">{item.details}</div>
                          )}
                        </div>
                        <span className="shrink-0 font-mono text-[11px] text-ink-500">
                          {formatDateTime(item.createdAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
