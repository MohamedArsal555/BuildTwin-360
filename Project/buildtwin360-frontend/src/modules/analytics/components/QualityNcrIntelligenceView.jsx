import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import {
  AlertTriangle,
  Building2,
  Camera,
  CheckCircle2,
  Clock,
  Eye,
  FileCheck2,
  Percent,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Wrench,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Button, Input, Modal, StatusPill, Table } from '@/design-system';
import { useToastStore } from '@/design-system/components/Toast/Toast';
import { useAuthStore, useHasRole } from '@/context/authStore';
import { ROLES } from '@/constants/roles';
import { projectsApi } from '@/modules/projects/api/projectsApi';
import {
  getSeverityBadge,
  getStatusBadge,
  ISSUE_SEVERITIES,
  issuesRisksApi,
} from '@/modules/issues-risks/api/issuesRisksApi';
import { buildQualityNcrTelemetry } from '../utils/qualityNcrTelemetry';

const QUALITY_WORKFLOW = ['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];

const ROOT_CAUSE_CATEGORIES = [
  { value: 'HONEYCOMBING', label: 'Concrete Honeycombing & Compaction Deficit' },
  { value: 'REBAR_COVER', label: 'Rebar Spacing & Cover Block Deviation' },
  { value: 'FORMWORK', label: 'Formwork / Shuttering Bulge & Slurry Leakage' },
  { value: 'CUBE_STRENGTH', label: '7/28-Day Cube Compressive Strength Lag' },
  { value: 'MEP_SLEEVE', label: 'MEP Sleeve & Conduit Embedment Misalignment' },
  { value: 'WORKMANSHIP', label: 'Surface Plastering & Finishing Workmanship' },
];

const getSafeImageUrl = (url) => {
  if (!url || typeof url !== 'string' || !url.trim()) return null;
  const trimmed = url.trim();
  if (trimmed.startsWith('blob:')) {
    try {
      const parsed = new URL(trimmed.replace(/^blob:/, ''));
      if (parsed.origin !== window.location.origin) return null;
    } catch {
      return null;
    }
  }
  if (trimmed.includes('storage.buildtwin360.com')) {
    return 'https://images.unsplash.com/photo-1541888946425-d0fbb18615f8?auto=format&fit=crop&w=800&q=80';
  }
  return trimmed;
};

export function QualityNcrIntelligenceView({ initialProjectId }) {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((state) => state.push);
  const currentUser = useAuthStore((s) => s.user);

  const canManage = useHasRole(
    ROLES.QUALITY_ENGINEER,
    ROLES.SITE_ENGINEER,
    ROLES.PROJECT_MANAGER,
    ROLES.DIRECTOR,
    ROLES.ADMIN,
    ROLES.DATA_ANALYST
  );

  const [selectedProjectId, setSelectedProjectId] = useState(initialProjectId || 1);
  const [activeTypeTab, setActiveTypeTab] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const [isCreateModalOpen, setCreateModalOpen] = useState(false);
  const [viewingIssue, setViewingIssue] = useState(null);
  const [auditingIssue, setAuditingIssue] = useState(null);
  const [assigningIssue, setAssigningIssue] = useState(null);
  const [resolvingIssue, setResolvingIssue] = useState(null);
  const [createEvidenceUrl, setCreateEvidenceUrl] = useState('');

  const { data: projects = [] } = useQuery({
    queryKey: ['projects-list'],
    queryFn: () => projectsApi.list({ size: 50 }),
    staleTime: 1000 * 60 * 5,
  });

  const projectId = selectedProjectId || projects[0]?.id || 1;

  const {
    data: issues = [],
    isLoading: isLoadingIssues,
    isRefetching,
    refetch: refetchIssues,
  } = useQuery({
    queryKey: ['quality-issues', projectId, statusFilter, severityFilter],
    queryFn: () =>
      issuesRisksApi
        .getIssuesByProject(projectId, {
          status: statusFilter,
          severity: severityFilter,
        })
        .catch(() => []),
    enabled: Boolean(projectId),
  });

  const { data: summary = {}, refetch: refetchSummary } = useQuery({
    queryKey: ['quality-summary', projectId],
    queryFn: () => issuesRisksApi.getIssueSummary(projectId).catch(() => ({})),
    enabled: Boolean(projectId),
  });

  const { data: overdueIssues = [] } = useQuery({
    queryKey: ['quality-overdue', projectId],
    queryFn: () => issuesRisksApi.getOverdueIssues(projectId).catch(() => []),
    enabled: Boolean(projectId),
  });

  const createForm = useForm({
    defaultValues: {
      title: '',
      description: '',
      issueType: 'NCR',
      severity: 'HIGH',
      rootCause: 'HONEYCOMBING',
      assignedTo: 'L&T Formwork Contractor',
      assignedToRole: 'CONTRACTOR',
      targetResolutionDate: new Date(Date.now() + 4 * 86400000).toISOString().split('T')[0],
      initialPhotoUrl: 'https://images.unsplash.com/photo-1541888946425-d0fbb18615f8?auto=format&fit=crop&w=800&q=80',
    },
  });

  const auditForm = useForm({
    defaultValues: {
      approved: true,
      verificationRemarks: '',
    },
  });

  const assignForm = useForm({
    defaultValues: {
      assignedTo: '',
      targetResolutionDate: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
    },
  });

  const resolveForm = useForm({
    defaultValues: {
      resolutionRemarks: '',
      resolutionPhotoUrl: 'https://images.unsplash.com/photo-1590381105924-c72589b9ef3f?auto=format&fit=crop&w=800&q=80',
    },
  });

  const filteredIssues = useMemo(() => {
    let list = Array.isArray(issues) ? issues : [];

    if (activeTypeTab !== 'ALL') {
      list = list.filter((item) => item.issueType === activeTypeTab);
    }
    if (severityFilter !== 'ALL') {
      list = list.filter((item) => item.severity === severityFilter);
    }
    if (statusFilter !== 'ALL') {
      list = list.filter((item) => item.status === statusFilter);
    }

    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (iss) =>
          (iss.ticketNumber && iss.ticketNumber.toLowerCase().includes(q)) ||
          (iss.title && iss.title.toLowerCase().includes(q)) ||
          (iss.description && iss.description.toLowerCase().includes(q)) ||
          (iss.assignedTo && iss.assignedTo.toLowerCase().includes(q))
      );
    }

    return list;
  }, [issues, activeTypeTab, severityFilter, statusFilter, search]);

  const telemetry = useMemo(
    () => buildQualityNcrTelemetry({ issues, summary, overdueIssues }),
    [issues, summary, overdueIssues]
  );

  const createNcrMutation = useMutation({
    mutationFn: (values) =>
      issuesRisksApi.createIssue({
        ...values,
        projectId: Number(projectId),
        reportedBy: currentUser?.name || 'QA Director',
        reportedRole: currentUser?.roles?.[0] || 'QUALITY_ENGINEER',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quality-issues', projectId] });
      queryClient.invalidateQueries({ queryKey: ['quality-summary', projectId] });
      pushToast('Quality Non-Conformance Report (NCR) logged.', 'success');
      setCreateModalOpen(false);
      createForm.reset();
      setCreateEvidenceUrl('');
    },
    onError: (err) => pushToast(err?.response?.data?.message || err.message, 'error'),
  });

  const assignMutation = useMutation({
    mutationFn: ({ id, payload }) => issuesRisksApi.assignIssue(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quality-issues', projectId] });
      queryClient.invalidateQueries({ queryKey: ['quality-summary', projectId] });
      pushToast('Contractor assigned with SLA target.', 'success');
      setAssigningIssue(null);
    },
    onError: (err) => pushToast(err?.response?.data?.message || err.message, 'error'),
  });

  const startProgressMutation = useMutation({
    mutationFn: (id) => issuesRisksApi.startProgress(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quality-issues', projectId] });
      pushToast('Rectification marked in progress.', 'success');
    },
    onError: (err) => pushToast(err?.response?.data?.message || err.message, 'error'),
  });

  const resolveMutation = useMutation({
    mutationFn: ({ id, payload }) => issuesRisksApi.resolveIssue(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quality-issues', projectId] });
      queryClient.invalidateQueries({ queryKey: ['quality-summary', projectId] });
      pushToast('Rectification proof submitted for QA audit.', 'success');
      setResolvingIssue(null);
    },
    onError: (err) => pushToast(err?.response?.data?.message || err.message, 'error'),
  });

  const verifyMutation = useMutation({
    mutationFn: ({ id, payload }) =>
      issuesRisksApi.verifyIssue(id, {
        ...payload,
        verifiedBy: currentUser?.name || 'QA Lead Auditor',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quality-issues', projectId] });
      queryClient.invalidateQueries({ queryKey: ['quality-summary', projectId] });
      pushToast('Quality audit completed.', 'success');
      setAuditingIssue(null);
      if (viewingIssue) setViewingIssue(null);
    },
    onError: (err) => pushToast(err?.response?.data?.message || err.message, 'error'),
  });

  const columns = [
    {
      key: 'ticketNumber',
      header: 'Incident',
      render: (row) => (
        <div className="flex flex-col gap-0.5 max-w-xs">
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-[11px] font-semibold text-brand-700 bg-brand-50 px-2 py-0.5 rounded border border-brand-200">
              {row.ticketNumber || `NCR-${row.id}`}
            </span>
            {row.overdue && row.status !== 'CLOSED' && (
              <span className="font-mono text-[10px] font-semibold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200">
                SLA Overdue
              </span>
            )}
          </div>
          <span className="font-semibold text-ink-900 text-xs mt-0.5 line-clamp-1" title={row.title}>
            {row.title}
          </span>
        </div>
      ),
    },
    {
      key: 'issueType',
      header: 'Type & Severity',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <span className="font-semibold text-xs text-ink-700">{row.issueType}</span>
          <span
            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${getSeverityBadge(
              row.severity
            ).replace('animate-pulse', '')}`}
          >
            {row.severity}
          </span>
        </div>
      ),
    },
    {
      key: 'workflow',
      header: 'Status',
      render: (row) => {
        const stepIndex = Math.max(0, QUALITY_WORKFLOW.indexOf(row.status));
        return (
          <div className="flex flex-col gap-1 min-w-[120px]">
            <StatusPill status={row.status} />
            <div className="flex items-center gap-1">
              {QUALITY_WORKFLOW.map((s, idx) => (
                <div
                  key={s}
                  title={s}
                  className={`h-1 flex-1 rounded-full ${
                    idx <= stepIndex ? (row.status === 'CLOSED' ? 'bg-emerald-500' : 'bg-brand-600') : 'bg-slate-200'
                  }`}
                />
              ))}
            </div>
          </div>
        );
      },
    },
    {
      key: 'contractor',
      header: 'Contractor & SLA',
      render: (row) => (
        <div className="flex flex-col text-xs text-ink-700">
          <span className="font-medium text-ink-900 truncate max-w-[160px]">{row.assignedTo || 'Unassigned'}</span>
          <span className="text-[11px] text-ink-500 font-mono">{row.targetResolutionDate || '—'}</span>
        </div>
      ),
    },
    {
      key: 'evidence',
      header: 'Evidence',
      render: (row) => {
        const safeInitial = getSafeImageUrl(row.initialPhotoUrl);
        const safeResolution = getSafeImageUrl(row.resolutionPhotoUrl);

        return (
          <div className="flex items-center gap-1.5">
            {safeInitial ? (
              <div
                onClick={() => setViewingIssue(row)}
                className="relative h-8 w-8 cursor-pointer overflow-hidden rounded-md border border-surface-border hover:border-brand-500"
                title="View defect evidence"
              >
                <img
                  src={safeInitial}
                  alt="Defect proof"
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>
            ) : (
              <span className="text-[11px] text-ink-400">—</span>
            )}

            {safeResolution && (
              <div
                onClick={() => setViewingIssue(row)}
                className="relative h-8 w-8 cursor-pointer overflow-hidden rounded-md border border-emerald-300 hover:border-emerald-500"
                title="View resolution proof"
              >
                <img
                  src={safeResolution}
                  alt="Resolution proof"
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1.5">
          <Button
            size="xs"
            variant="ghost"
            title="Inspect full quality dossier"
            onClick={() => setViewingIssue(row)}
            className="text-ink-600 hover:text-brand-700"
          >
            <Eye className="h-4 w-4" />
          </Button>

          {row.status === 'OPEN' && canManage && (
            <Button
              size="xs"
              variant="outline"
              onClick={() => {
                setAssigningIssue(row);
                assignForm.setValue('assignedTo', row.assignedTo || 'L&T Formwork Contractor');
              }}
              className="text-xs"
            >
              <UserCheck className="mr-1 h-3.5 w-3.5 text-brand-600" /> Assign
            </Button>
          )}

          {row.status === 'ASSIGNED' && canManage && (
            <Button
              size="xs"
              variant="outline"
              onClick={() => startProgressMutation.mutate(row.id)}
              isLoading={startProgressMutation.isPending}
              className="text-xs"
            >
              <Wrench className="mr-1 h-3.5 w-3.5" /> Start
            </Button>
          )}

          {row.status === 'IN_PROGRESS' && canManage && (
            <Button
              size="xs"
              variant="outline"
              onClick={() => {
                setResolvingIssue(row);
                resolveForm.setValue('resolutionRemarks', 'Defect grouted and cured with micro-concrete as per spec.');
              }}
              className="text-xs"
            >
              <FileCheck2 className="mr-1 h-3.5 w-3.5 text-amber-600" /> Fix
            </Button>
          )}

          {row.status === 'RESOLVED' && canManage && (
            <Button
              size="xs"
              onClick={() => {
                setAuditingIssue(row);
                auditForm.reset({ approved: true, verificationRemarks: 'Passed visual & rebound hammer inspection.' });
              }}
              className="text-xs"
            >
              <ShieldCheck className="mr-1 h-3.5 w-3.5" /> Verify
            </Button>
          )}
        </div>
      ),
    },
  ];

  const qualityComplianceStatus =
    telemetry.passRate >= 80 && telemetry.criticalCount === 0
      ? 'PASSING'
      : telemetry.criticalCount > 0
      ? 'AUDIT_FAILURES'
      : 'WARNING';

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

          <StatusPill status={qualityComplianceStatus} />
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              refetchIssues();
              refetchSummary();
              pushToast('Quality metrics synchronized.', 'success');
            }}
            disabled={isRefetching}
            className="text-xs"
          >
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${isRefetching ? 'animate-spin' : ''}`} />
            Refresh
          </Button>

          {canManage && (
            <Button
              size="sm"
              onClick={() => {
                setCreateModalOpen(true);
                createForm.reset();
              }}
              className="text-xs font-semibold"
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Raise Quality NCR
            </Button>
          )}
        </div>
      </div>

      {/* 4 Essential KPI Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-surface-border bg-surface-card p-4 shadow-2xs">
          <div className="flex items-center justify-between text-ink-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Open Incidents</span>
            <Clock className="h-4 w-4 text-brand-600" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold text-ink-900">{telemetry.activeOpenCount}</span>
            <span className="text-[11px] text-ink-500">
              {telemetry.inProgressCount} in rectification
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface-card p-4 shadow-2xs">
          <div className="flex items-center justify-between text-ink-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Critical Blockers</span>
            <ShieldAlert className="h-4 w-4 text-rose-600" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold text-ink-900">{telemetry.criticalCount}</span>
            <span
              className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                telemetry.criticalCount > 0
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
              }`}
            >
              {telemetry.criticalCount > 0 ? 'Action Required' : 'Clear'}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface-card p-4 shadow-2xs">
          <div className="flex items-center justify-between text-ink-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Resolution Rate</span>
            <Percent className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold text-ink-900">{telemetry.passRate}%</span>
            <span className="text-[11px] text-ink-500">
              {telemetry.closedCount} / {telemetry.total} closed
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface-card p-4 shadow-2xs">
          <div className="flex items-center justify-between text-ink-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Overdue SLA</span>
            <AlertTriangle className={`h-4 w-4 ${telemetry.overdueCount > 0 ? 'text-amber-600' : 'text-ink-400'}`} />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold text-ink-900">{telemetry.overdueCount}</span>
            <span className="text-[11px] text-ink-500">
              {telemetry.overdueCount === 0 ? 'All within SLA' : 'Escalations open'}
            </span>
          </div>
        </div>
      </div>

      {/* 2 Clean Visual Charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5 rounded-xl border border-surface-border bg-surface-card p-5 shadow-2xs flex flex-col">
          <div className="flex items-center justify-between border-b border-surface-border pb-3">
            <h3 className="text-sm font-bold text-ink-900">Incident Classification</h3>
            <span className="text-[11px] font-medium text-ink-500">{telemetry.total} Total</span>
          </div>

          {telemetry.typeChartData.length > 0 ? (
            <div className="h-56 w-full pt-3">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={telemetry.typeChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={76}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {telemetry.typeChartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val) => [`${val} tickets`, 'Count']}
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      borderRadius: '8px',
                      color: '#fff',
                      fontSize: '11px',
                    }}
                  />
                  <Legend verticalAlign="bottom" iconSize={8} wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
              <CheckCircle2 className="h-8 w-8 text-emerald-500 mb-2" />
              <p className="text-xs font-semibold text-ink-800">No Quality Incidents Logged</p>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 rounded-xl border border-surface-border bg-surface-card p-5 shadow-2xs flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-surface-border pb-3">
            <h3 className="text-sm font-bold text-ink-900">Severity &amp; Resolution Status</h3>
            <div className="flex items-center gap-3 text-[11px] font-medium text-ink-600">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-blue-500" /> Open
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-amber-500" /> Rectifying
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" /> Closed
              </span>
            </div>
          </div>

          <div className="h-56 w-full pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={telemetry.severityChartData} barSize={22}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="severity" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    color: '#fff',
                    fontSize: '11px',
                  }}
                />
                <Bar dataKey="Open" stackId="a" fill="#3b82f6" />
                <Bar dataKey="InProgress" stackId="a" fill="#f59e0b" />
                <Bar dataKey="Closed" stackId="a" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Quality & NCR Register */}
      <div className="flex flex-col gap-3 rounded-xl border border-surface-border bg-surface-card p-4 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-surface-border pb-3">
          <div className="flex items-center gap-1 overflow-x-auto">
            {[
              { id: 'ALL', label: 'All Incidents', count: telemetry.total },
              { id: 'NCR', label: 'NCR', count: telemetry.ncrCount },
              { id: 'SNAG', label: 'Snags', count: telemetry.snagCount },
              { id: 'BLOCKER', label: 'Blockers', count: telemetry.blockerCount },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTypeTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  activeTypeTab === tab.id
                    ? 'bg-brand-600 text-white'
                    : 'bg-surface-subtle text-ink-600 hover:bg-slate-200'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    activeTypeTab === tab.id ? 'bg-white/20 text-white' : 'bg-slate-200 text-ink-700'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px]">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
              <input
                type="text"
                placeholder="Search ticket, defect, contractor..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-lg border border-surface-border bg-white py-1.5 pl-8 pr-3 text-xs outline-none focus:border-brand-500"
              />
            </div>

            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="rounded-lg border border-surface-border bg-white px-2.5 py-1.5 text-xs text-ink-700 outline-none"
            >
              <option value="ALL">All Severities</option>
              {ISSUE_SEVERITIES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-surface-border bg-white px-2.5 py-1.5 text-xs text-ink-700 outline-none"
            >
              <option value="ALL">All Statuses</option>
              {QUALITY_WORKFLOW.map((st) => (
                <option key={st} value={st}>
                  {st.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          </div>
        </div>

        <Table
          columns={columns}
          data={filteredIssues}
          rowKey={(row) => row.id || row.ticketNumber}
          isLoading={isLoadingIssues}
          emptyMessage="No quality or NCR tickets match the selected criteria."
        />
      </div>

      {/* MODAL 1: RAISE QUALITY NCR */}
      <Modal
        open={isCreateModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="Raise Quality Non-Conformance Report (NCR)"
        size="lg"
        footer={
          <div className="flex w-full items-center justify-between">
            <Button variant="outline" onClick={() => setCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={createForm.handleSubmit((values) => createNcrMutation.mutate(values))}
              isLoading={createNcrMutation.isPending}
              className="font-semibold"
            >
              <FileCheck2 className="mr-1.5 h-4 w-4" /> Log Quality NCR
            </Button>
          </div>
        }
      >
        <form className="flex flex-col gap-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Defect Title *"
              placeholder="e.g. Concrete Honeycombing on Level 3 Column C4"
              {...createForm.register('title', { required: 'Title is required' })}
              error={createForm.formState.errors.title?.message}
            />

            <div>
              <label className="mb-1 block font-semibold text-ink-700">Defect Classification *</label>
              <select
                {...createForm.register('issueType')}
                className="w-full rounded-lg border border-surface-border bg-white p-2 text-xs text-ink-900 outline-none focus:border-brand-500"
              >
                <option value="NCR">NCR (Non-Conformance Report)</option>
                <option value="SNAG">Snag (Finishing Defect)</option>
                <option value="BLOCKER">Critical Blocker</option>
                <option value="ISSUE">General Quality Deviation</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block font-semibold text-ink-700">Non-Conformance Description *</label>
            <textarea
              rows={3}
              placeholder="Describe exact defect location, measurements, or material batch..."
              {...createForm.register('description', { required: 'Description is required' })}
              className="w-full rounded-lg border border-surface-border bg-white p-2.5 text-xs text-ink-900 outline-none focus:border-brand-500"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block font-semibold text-ink-700">Severity Level *</label>
              <select
                {...createForm.register('severity')}
                className="w-full rounded-lg border border-surface-border bg-white p-2 text-xs text-ink-900 outline-none focus:border-brand-500 font-semibold"
              >
                <option value="CRITICAL">CRITICAL</option>
                <option value="HIGH">HIGH</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="LOW">LOW</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block font-semibold text-ink-700">Root Cause Category *</label>
              <select
                {...createForm.register('rootCause')}
                className="w-full rounded-lg border border-surface-border bg-white p-2 text-xs text-ink-900 outline-none focus:border-brand-500"
              >
                {ROOT_CAUSE_CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            <Input
              type="date"
              label="SLA Due Date *"
              {...createForm.register('targetResolutionDate', { required: 'Due date is required' })}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Assigned Contractor *"
              placeholder="e.g. L&T Formwork Team"
              {...createForm.register('assignedTo', { required: 'Contractor is required' })}
            />

            <Input
              label="Initial Photo Evidence URL"
              placeholder="https://images.unsplash.com/photo-..."
              {...createForm.register('initialPhotoUrl')}
              onChange={(e) => setCreateEvidenceUrl(e.target.value)}
            />
          </div>

          {(createEvidenceUrl || createForm.watch('initialPhotoUrl')) && (
            <div className="rounded-lg border border-surface-border p-3 bg-surface-subtle">
              <span className="font-semibold text-ink-700 text-xs">Evidence Preview:</span>
              <div className="mt-2 h-32 w-full max-w-xs overflow-hidden rounded-lg border border-surface-border">
                <img
                  src={getSafeImageUrl(createEvidenceUrl || createForm.watch('initialPhotoUrl'))}
                  alt="Defect preview"
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>
            </div>
          )}
        </form>
      </Modal>

      {/* MODAL 2: INSPECT FULL QUALITY NCR DOSSIER */}
      {viewingIssue && (
        <Modal
          open={Boolean(viewingIssue)}
          onClose={() => setViewingIssue(null)}
          title={`Incident Dossier: ${viewingIssue.ticketNumber || `NCR-${viewingIssue.id}`}`}
          size="lg"
          footer={
            <div className="flex w-full items-center justify-between">
              <Button variant="outline" onClick={() => setViewingIssue(null)}>
                Close
              </Button>
              {viewingIssue.status === 'RESOLVED' && canManage && (
                <Button
                  className="bg-emerald-600 text-white hover:bg-emerald-700"
                  onClick={() => {
                    setAuditingIssue(viewingIssue);
                    auditForm.reset({ approved: true, verificationRemarks: 'Verified on site. All specs met.' });
                  }}
                >
                  <ShieldCheck className="mr-1.5 h-4 w-4" /> Conduct QA Verification
                </Button>
              )}
            </div>
          }
        >
          <div className="flex flex-col gap-4 text-xs">
            <div className="rounded-xl border border-surface-border bg-surface-subtle/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-surface-border pb-2.5">
                <div>
                  <span className="font-mono text-xs font-bold text-brand-700 bg-brand-100 px-2 py-0.5 rounded">
                    {viewingIssue.ticketNumber || `NCR-${viewingIssue.id}`}
                  </span>
                  <h3 className="text-sm font-bold text-ink-900 mt-1">{viewingIssue.title}</h3>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase ${getSeverityBadge(
                      viewingIssue.severity
                    ).replace('animate-pulse', '')}`}
                  >
                    {viewingIssue.severity}
                  </span>
                  <StatusPill status={viewingIssue.status} />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3 text-[11px]">
                <div>
                  <span className="text-ink-500">Reported By:</span>
                  <p className="font-semibold text-ink-900 mt-0.5">{viewingIssue.reportedBy || 'QA Engineer'}</p>
                </div>
                <div>
                  <span className="text-ink-500">Contractor:</span>
                  <p className="font-semibold text-ink-900 mt-0.5">{viewingIssue.assignedTo || 'Unassigned'}</p>
                </div>
                <div>
                  <span className="text-ink-500">Target SLA:</span>
                  <p className="font-semibold text-ink-900 mt-0.5">{viewingIssue.targetResolutionDate || '—'}</p>
                </div>
                <div>
                  <span className="text-ink-500">Logged Date:</span>
                  <p className="font-semibold text-ink-900 mt-0.5">
                    {viewingIssue.createdAt ? new Date(viewingIssue.createdAt).toLocaleDateString() : 'Active'}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl border border-surface-border p-3.5 bg-surface-card flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-ink-900 text-xs">Initial Capture</span>
                    <StatusPill status="OPEN" />
                  </div>
                  {getSafeImageUrl(viewingIssue.initialPhotoUrl) ? (
                    <div className="h-44 w-full overflow-hidden rounded-lg border border-surface-border">
                      <img
                        src={getSafeImageUrl(viewingIssue.initialPhotoUrl)}
                        alt="Defect evidence"
                        className="h-full w-full object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    </div>
                  ) : (
                    <div className="flex h-44 items-center justify-center rounded-lg bg-surface-subtle text-ink-400">
                      No initial photo
                    </div>
                  )}
                </div>
                <p className="mt-2 text-[11px] text-ink-600">{viewingIssue.description || 'Reported on site'}</p>
              </div>

              <div className="rounded-xl border border-surface-border p-3.5 bg-surface-card flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-ink-900 text-xs">Resolution Proof</span>
                    <StatusPill status={viewingIssue.resolutionPhotoUrl ? 'RESOLVED' : 'PENDING'} />
                  </div>
                  {getSafeImageUrl(viewingIssue.resolutionPhotoUrl) ? (
                    <div className="h-44 w-full overflow-hidden rounded-lg border border-emerald-200">
                      <img
                        src={getSafeImageUrl(viewingIssue.resolutionPhotoUrl)}
                        alt="Resolution proof"
                        className="h-full w-full object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    </div>
                  ) : (
                    <div className="flex h-44 flex-col items-center justify-center rounded-lg bg-surface-subtle text-ink-400">
                      <Camera className="h-6 w-6 text-ink-300 mb-1" />
                      <span>Pending resolution photo</span>
                    </div>
                  )}
                </div>
                <p className="mt-2 text-[11px] text-ink-600">
                  {viewingIssue.resolutionRemarks || 'Pending rectification completion.'}
                </p>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* MODAL 3: CONDUCT QA AUDIT & VERIFICATION */}
      {auditingIssue && (
        <Modal
          open={Boolean(auditingIssue)}
          onClose={() => setAuditingIssue(null)}
          title={`QA Site Audit: ${auditingIssue.ticketNumber || `NCR-${auditingIssue.id}`}`}
          size="md"
          footer={
            <div className="flex w-full items-center justify-between">
              <Button variant="outline" onClick={() => setAuditingIssue(null)}>
                Cancel
              </Button>
              <div className="flex gap-2">
                <Button
                  variant="danger"
                  onClick={() => {
                    auditForm.setValue('approved', false);
                    auditForm.handleSubmit((values) =>
                      verifyMutation.mutate({
                        id: auditingIssue.id,
                        payload: { ...values, approved: false },
                      })
                    )();
                  }}
                  isLoading={verifyMutation.isPending}
                >
                  <XCircle className="mr-1.5 h-4 w-4" /> Reject
                </Button>
                <Button
                  className="bg-emerald-600 text-white hover:bg-emerald-700 font-semibold"
                  onClick={() => {
                    auditForm.setValue('approved', true);
                    auditForm.handleSubmit((values) =>
                      verifyMutation.mutate({
                        id: auditingIssue.id,
                        payload: { ...values, approved: true },
                      })
                    )();
                  }}
                  isLoading={verifyMutation.isPending}
                >
                  <ShieldCheck className="mr-1.5 h-4 w-4" /> Pass &amp; Close
                </Button>
              </div>
            </div>
          }
        >
          <div className="flex flex-col gap-4 text-xs">
            <div className="rounded-lg bg-surface-subtle p-3 border border-surface-border">
              <p className="font-bold text-ink-900">{auditingIssue.title}</p>
              <p className="mt-1 text-ink-600">
                {auditingIssue.resolutionRemarks || 'Rectified as per instructions.'}
              </p>
            </div>

            <label className="flex flex-col gap-1.5 font-semibold text-ink-700">
              Auditor Remarks *
              <textarea
                rows={3}
                placeholder="e.g. Inspected on site. Rebound hammer test passed."
                {...auditForm.register('verificationRemarks', { required: 'Verification remarks are required' })}
                className="w-full rounded-lg border border-surface-border bg-white p-2.5 text-xs text-ink-900 outline-none focus:border-brand-500"
              />
            </label>
          </div>
        </Modal>
      )}

      {/* MODAL 4: ASSIGN CONTRACTOR */}
      {assigningIssue && (
        <Modal
          open={Boolean(assigningIssue)}
          onClose={() => setAssigningIssue(null)}
          title={`Assign Contractor: ${assigningIssue.ticketNumber || `NCR-${assigningIssue.id}`}`}
          size="md"
          footer={
            <div className="flex w-full items-center justify-between">
              <Button variant="outline" onClick={() => setAssigningIssue(null)}>
                Cancel
              </Button>
              <Button
                onClick={assignForm.handleSubmit((values) =>
                  assignMutation.mutate({
                    id: assigningIssue.id,
                    payload: values,
                  })
                )}
                isLoading={assignMutation.isPending}
              >
                Confirm Allocation
              </Button>
            </div>
          }
        >
          <form className="flex flex-col gap-4 text-xs">
            <Input
              label="Rectifying Contractor *"
              placeholder="e.g. Apex Civil Contractors"
              {...assignForm.register('assignedTo', { required: 'Contractor is required' })}
            />
            <Input
              type="date"
              label="SLA Deadline *"
              {...assignForm.register('targetResolutionDate', { required: 'Deadline is required' })}
            />
          </form>
        </Modal>
      )}

      {/* MODAL 5: SUBMIT FIX & PROOF */}
      {resolvingIssue && (
        <Modal
          open={Boolean(resolvingIssue)}
          onClose={() => setResolvingIssue(null)}
          title={`Submit Rectification Proof: ${resolvingIssue.ticketNumber || `NCR-${resolvingIssue.id}`}`}
          size="md"
          footer={
            <div className="flex w-full items-center justify-between">
              <Button variant="outline" onClick={() => setResolvingIssue(null)}>
                Cancel
              </Button>
              <Button
                onClick={resolveForm.handleSubmit((values) =>
                  resolveMutation.mutate({
                    id: resolvingIssue.id,
                    payload: values,
                  })
                )}
                isLoading={resolveMutation.isPending}
              >
                Submit for Audit
              </Button>
            </div>
          }
        >
          <form className="flex flex-col gap-4 text-xs">
            <div>
              <label className="mb-1 block font-semibold text-ink-700">Rectification Actions Taken *</label>
              <textarea
                rows={3}
                placeholder="Explain the technical fix applied..."
                {...resolveForm.register('resolutionRemarks', { required: 'Remarks required' })}
                className="w-full rounded-lg border border-surface-border bg-white p-2.5 text-xs text-ink-900 outline-none focus:border-brand-500"
              />
            </div>
            <Input
              label="Resolution Photo URL"
              placeholder="https://images.unsplash.com/..."
              {...resolveForm.register('resolutionPhotoUrl')}
            />
          </form>
        </Modal>
      )}
    </div>
  );
}
