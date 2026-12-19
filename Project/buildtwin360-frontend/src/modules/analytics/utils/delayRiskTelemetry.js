const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function parseIsoDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const match = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  return new Date(Date.UTC(year, month, day));
}

export function formatDisplayDate(dateStr) {
  const date = parseIsoDate(dateStr);
  if (!date) return '—';
  return `${MONTH_NAMES[date.getUTCMonth()]} ${date.getUTCDate()}, ${date.getUTCFullYear()}`;
}

function addDaysToIso(dateStr, days) {
  const date = parseIsoDate(dateStr);
  if (!date) return '';
  const shifted = new Date(date.getTime() + Number(days || 0) * 86400000);
  return shifted.toISOString().slice(0, 10);
}

function diffDays(laterIso, earlierIso) {
  const later = parseIsoDate(laterIso);
  const earlier = parseIsoDate(earlierIso);
  if (!later || !earlier) return 0;
  return Math.round((later.getTime() - earlier.getTime()) / 86400000);
}

function evaluatePackageForecast(pkg, todayIso) {
  const plannedDate = pkg.plannedEndDate || pkg.endDate || '';
  const status = String(pkg.status || 'PLANNED').toUpperCase();
  const rawProgress = Number(pkg.progressPercentage);
  const progress = Number.isFinite(rawProgress)
    ? Math.max(0, Math.min(100, Math.round(rawProgress)))
    : status === 'COMPLETED'
    ? 100
    : status === 'IN_PROGRESS'
    ? 45
    : 0;

  let varianceDays = 0;
  if (status === 'COMPLETED') {
    if (pkg.actualEndDate && plannedDate) {
      varianceDays = Math.max(0, diffDays(pkg.actualEndDate, plannedDate));
    }
  } else if (status === 'ON_HOLD' || status === 'DELAYED') {
    const overdue = plannedDate ? diffDays(todayIso, plannedDate) : 0;
    varianceDays = Math.max(7, overdue);
  } else if (plannedDate && progress < 100) {
    varianceDays = Math.max(0, diffDays(todayIso, plannedDate));
  }

  return {
    id: pkg.id,
    code: pkg.code || pkg.wbsCode || `WBS-${pkg.id}`,
    name: pkg.name || 'Work Package',
    discipline: pkg.discipline || 'CIVIL',
    contractor: pkg.assignedContractor || '',
    plannedDate,
    forecastDate: plannedDate ? addDaysToIso(plannedDate, varianceDays) : '',
    varianceDays,
    progress,
    status,
    isAtRisk: varianceDays > 0 || status === 'ON_HOLD' || status === 'DELAYED',
  };
}

function buildSCurveSeries({ project, avgProgress, spi, estimatedSlipDays }) {
  const start = parseIsoDate(project?.plannedStartDate || project?.startDate) || new Date(Date.UTC(2026, 8, 1));
  const end = parseIsoDate(project?.plannedEndDate || project?.endDate) || new Date(start.getTime() + 180 * 86400000);
  const totalMs = Math.max(30 * 86400000, end.getTime() - start.getTime());

  const plannedWeights = [5, 18, 38, 62, 84, 100];
  const actualShapes = [0.16, 0.48, 1.0];
  const forecastShapes = [0.38, 0.72, 1.0];

  const rawActual = Math.max(0, Math.min(100, avgProgress));
  const actualMid =
    estimatedSlipDays > 0 && spi < 0.9 ? Math.min(rawActual, plannedWeights[2] - 4) : rawActual;
  const finalForecast = Math.max(actualMid, estimatedSlipDays > 0 ? 94 : 100);

  return plannedWeights.map((planned, idx) => {
    const pointDate = new Date(start.getTime() + totalMs * (idx / (plannedWeights.length - 1)));
    const label = `${MONTH_NAMES[pointDate.getUTCMonth()]} ${String(pointDate.getUTCFullYear()).slice(-2)}`;

    const actual = idx <= 2 ? Math.round(actualMid * actualShapes[idx]) : null;
    const forecast =
      idx === 2
        ? actual
        : idx > 2
        ? Math.round(actualMid + (finalForecast - actualMid) * forecastShapes[idx - 3])
        : null;

    return {
      period: label,
      planned,
      actual,
      forecast,
    };
  });
}

function buildDelayDrivers({ delayedRows, openIssues }) {
  const counts = {
    'Schedule & Hold Delays': delayedRows.length,
    'Quality & NCR Hold': openIssues.filter((i) => String(i.type || i.issueType || '').toUpperCase() === 'NCR').length,
    'Critical Execution Blockers': openIssues.filter(
      (i) =>
        String(i.type || i.issueType || '').toUpperCase() === 'BLOCKER' ||
        String(i.severity || '').toUpperCase() === 'CRITICAL'
    ).length,
    'Pending Snag Rectification': openIssues.filter((i) => String(i.type || i.issueType || '').toUpperCase() === 'SNAG').length,
  };

  const palette = {
    'Schedule & Hold Delays': '#d97706',
    'Quality & NCR Hold': '#e11d48',
    'Critical Execution Blockers': '#7c3aed',
    'Pending Snag Rectification': '#0284c7',
  };

  const entries = Object.entries(counts).filter(([, count]) => count > 0);
  const total = entries.reduce((sum, [, count]) => sum + count, 0);
  if (total === 0) return [];

  return entries
    .map(([label, count]) => ({
      label,
      count,
      share: Math.round((count / total) * 100),
      color: palette[label],
    }))
    .sort((a, b) => b.count - a.count);
}

/** Computes concise, project-scoped delay-risk KPIs, trajectory series, and work package forecasts. */
export function buildDelayRiskTelemetry({ project, analytics, packages = [], issues = [], todayIso }) {
  const referenceToday = todayIso || new Date().toISOString().slice(0, 10);
  const rows = (packages || []).map((pkg) => evaluatePackageForecast(pkg, referenceToday));
  const delayedRows = rows.filter((r) => r.isAtRisk);
  const openIssues = (issues || []).filter(
    (issue) => !['CLOSED', 'RESOLVED', 'VERIFIED'].includes(String(issue.status || '').toUpperCase())
  );

  const spi = Number.isFinite(Number(analytics?.spi))
    ? Number(analytics.spi)
    : project?.status === 'ACTIVE'
    ? 0.85
    : 1.0;

  const activeBlockersCount =
    analytics?.activeBlockersCount ??
    openIssues.filter(
      (i) =>
        String(i.type || i.issueType || '').toUpperCase() === 'BLOCKER' ||
        String(i.severity || '').toUpperCase() === 'CRITICAL'
    ).length;

  const maxPackageSlip = delayedRows.reduce((max, r) => Math.max(max, r.varianceDays), 0);
  const estimatedSlipDays =
    maxPackageSlip > 0
      ? maxPackageSlip
      : analytics?.scheduleHealth === 'DELAYED'
      ? Math.max(5, Math.round((1 - Math.min(spi, 0.99)) * 24))
      : 0;

  const spiGap = spi < 1 ? Math.round((1 - Math.max(0, spi)) * 45) : 0;
  const blockerPenalty = Math.min(25, activeBlockersCount * 8);
  const delayedPenalty = Math.min(25, delayedRows.length * 7);
  const riskScore = Math.max(8, Math.min(95, spiGap + blockerPenalty + delayedPenalty));
  const riskTier = riskScore >= 65 ? 'High Risk' : riskScore >= 35 ? 'Moderate Risk' : 'Low Risk';

  const plannedHandover = project?.plannedEndDate || project?.endDate || '';
  const forecastHandover = plannedHandover ? addDaysToIso(plannedHandover, estimatedSlipDays) : '';

  const avgProgress =
    rows.length > 0
      ? Math.round(rows.reduce((sum, r) => sum + r.progress, 0) / rows.length)
      : project?.status === 'COMPLETED'
      ? 100
      : 0;

  const scheduleStatus =
    analytics?.scheduleHealth || (estimatedSlipDays > 0 || spi < 0.9 ? 'DELAYED' : 'ON_SCHEDULE');

  return {
    rows,
    delayedCount: delayedRows.length,
    openIssuesCount: openIssues.length,
    activeBlockersCount,
    riskScore,
    riskTier,
    spi,
    estimatedSlipDays,
    plannedHandover,
    forecastHandover,
    scheduleStatus,
    drivers: buildDelayDrivers({ delayedRows, openIssues }),
    curveData: buildSCurveSeries({ project, avgProgress, spi, estimatedSlipDays }),
  };
}

