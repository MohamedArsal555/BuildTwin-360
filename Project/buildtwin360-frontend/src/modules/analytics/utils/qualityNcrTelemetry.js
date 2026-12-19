const TYPE_META = [
  { key: 'NCR', label: 'NCR', color: '#0284c7' },
  { key: 'SNAG', label: 'Snag', color: '#f59e0b' },
  { key: 'BLOCKER', label: 'Blocker', color: '#e11d48' },
  { key: 'ISSUE', label: 'Site Issue', color: '#6366f1' },
  { key: 'RISK', label: 'Project Risk', color: '#10b981' },
];

/** Computes real project-scoped Quality & NCR KPIs and chart series from project issues. */
export function buildQualityNcrTelemetry({ issues = [], summary = {}, overdueIssues = [] }) {
  const list = Array.isArray(issues) ? issues : [];

  const total = summary?.totalIssues ?? list.length;
  const ncrCount = summary?.ncrCount ?? list.filter((i) => i.issueType === 'NCR').length;
  const snagCount = summary?.snagCount ?? list.filter((i) => i.issueType === 'SNAG').length;
  const blockerCount = summary?.blockerCount ?? list.filter((i) => i.issueType === 'BLOCKER').length;
  const criticalCount =
    summary?.criticalCount ??
    list.filter((i) => i.severity === 'CRITICAL' && i.status !== 'CLOSED').length;

  const openCount = summary?.openCount ?? list.filter((i) => i.status === 'OPEN').length;
  const inProgressCount =
    (summary?.assignedCount ?? list.filter((i) => i.status === 'ASSIGNED').length) +
    (summary?.inProgressCount ?? list.filter((i) => i.status === 'IN_PROGRESS').length);
  const resolvedCount = summary?.resolvedCount ?? list.filter((i) => i.status === 'RESOLVED').length;
  const closedCount = summary?.closedCount ?? list.filter((i) => i.status === 'CLOSED').length;
  const overdueCount =
    (Array.isArray(overdueIssues) ? overdueIssues.length : 0) || summary?.overdueCount || 0;

  const activeOpenCount = openCount + inProgressCount + resolvedCount;
  const passRate =
    summary?.resolutionPercentage != null
      ? Math.round(Number(summary.resolutionPercentage))
      : total > 0
      ? Math.round((closedCount / total) * 100)
      : 100;

  const typeCounts = TYPE_META.map((item) => {
    const count =
      item.key === 'NCR' && summary?.ncrCount != null
        ? summary.ncrCount
        : item.key === 'SNAG' && summary?.snagCount != null
        ? summary.snagCount
        : item.key === 'BLOCKER' && summary?.blockerCount != null
        ? summary.blockerCount
        : list.filter((i) => i.issueType === item.key).length;
    return { name: item.label, value: count, color: item.color };
  }).filter((entry) => entry.value > 0);

  const countBy = (sev, statuses) =>
    list.filter((i) => i.severity === sev && statuses.includes(i.status)).length;

  const severityChartData = [
    {
      severity: 'Critical',
      Open: countBy('CRITICAL', ['OPEN', 'ASSIGNED']),
      InProgress: countBy('CRITICAL', ['IN_PROGRESS', 'RESOLVED']),
      Closed: countBy('CRITICAL', ['CLOSED']),
    },
    {
      severity: 'High',
      Open: countBy('HIGH', ['OPEN', 'ASSIGNED']),
      InProgress: countBy('HIGH', ['IN_PROGRESS', 'RESOLVED']),
      Closed: countBy('HIGH', ['CLOSED']),
    },
    {
      severity: 'Medium',
      Open: countBy('MEDIUM', ['OPEN', 'ASSIGNED']),
      InProgress: countBy('MEDIUM', ['IN_PROGRESS', 'RESOLVED']),
      Closed: countBy('MEDIUM', ['CLOSED']),
    },
    {
      severity: 'Low',
      Open: countBy('LOW', ['OPEN', 'ASSIGNED']),
      InProgress: countBy('LOW', ['IN_PROGRESS', 'RESOLVED']),
      Closed: countBy('LOW', ['CLOSED']),
    },
  ];

  return {
    total,
    ncrCount,
    snagCount,
    blockerCount,
    criticalCount,
    activeOpenCount,
    inProgressCount,
    closedCount,
    overdueCount,
    passRate,
    typeChartData: typeCounts,
    severityChartData,
  };
}

