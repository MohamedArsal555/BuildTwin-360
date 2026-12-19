export function formatCurrencyCompact(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num === 0) return '₹0';
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';
  if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(2)} Cr`;
  if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(2)} L`;
  if (abs >= 1e3) return `${sign}₹${(abs / 1e3).toFixed(1)} K`;
  return `${sign}₹${abs.toFixed(0)}`;
}

export function cleanHealthIndexValue(rawValue = '') {
  const text = String(rawValue ?? '');
  const cleaned = text.replace(/\s*\((green|amber|red|yellow)\)/gi, '').trim();
  const numericScore = Number.parseFloat(cleaned);
  const isHealthy = Number.isFinite(numericScore) ? numericScore >= 80 : /\bgreen\b/i.test(text);
  return {
    label: cleaned || '—',
    numericScore: Number.isFinite(numericScore) ? numericScore : null,
    isHealthy,
  };
}

/** Merges real projects, analytics aggregations, EVM snapshots, and custom KPI entries into clean portfolio rows. */
export function buildPortfolioHealthSummary({
  projects = [],
  analyticsByProject = {},
  evmByProject = {},
  customEntries = [],
}) {
  const projectRows = (Array.isArray(projects) ? projects : []).map((proj) => {
    const id = Number(proj.id);
    const agg = analyticsByProject[id] || {};
    const evm = evmByProject[id] || {};

    const healthScore =
      agg.compositeHealthScore != null
        ? Number(agg.compositeHealthScore)
        : proj.status === 'ACTIVE'
        ? 75
        : 70;

    const cpi = Number.isFinite(Number(evm.costPerformanceIndex))
      ? Number(evm.costPerformanceIndex)
      : Number(agg.cpi ?? 1);

    const spi = Number.isFinite(Number(evm.schedulePerformanceIndex))
      ? Number(evm.schedulePerformanceIndex)
      : Number(agg.spi ?? 1);

    const earnedValue = Number(evm.earnedValue || 0);
    const actualCost = Number(evm.actualCost || 0);
    const plannedValue = Number(evm.plannedValue || 0);

    return {
      id: `proj-${id}`,
      code: proj.code || `PRJ-${id}`,
      projectName: proj.name || `Project #${id}`,
      healthScore,
      healthLabel: `${healthScore.toFixed(1)} / 100`,
      isHealthy: healthScore >= 80,
      cpi,
      spi,
      earnedValue,
      actualCost,
      plannedValue,
      progressPct: evm.actualProgressPercentage || '0%',
      budgetHealth: agg.budgetHealth || evm.cpiStatus || 'ON_BUDGET',
      scheduleHealth: agg.scheduleHealth || evm.spiStatus || 'ON_SCHEDULE',
      overallStatus: agg.overallHealthStatus || (healthScore >= 70 ? 'GOOD' : 'WARNING'),
      isCustom: false,
    };
  });

  // Include custom entries added interactively (or fallback items only when live projects are unavailable)
  const extraEntries = (Array.isArray(customEntries) ? customEntries : [])
    .filter((entry) => projectRows.length === 0 || entry.isUserAdded)
    .map((entry) => {
      const parsedHealth = cleanHealthIndexValue(entry.healthIndex);
      const parsedRisk = Number.parseFloat(String(entry.delayRisk ?? ''));
      const inferredSpi = Number.isFinite(parsedRisk) ? Math.max(0.4, Number((1 - parsedRisk / 200).toFixed(2))) : 1.0;

      return {
        id: entry.id || entry.project,
        code: 'KPI',
        projectName: entry.project || 'Custom Portfolio Entry',
        healthScore: parsedHealth.numericScore ?? 80,
        healthLabel: parsedHealth.label,
        isHealthy: parsedHealth.isHealthy,
        cpi: 1.0,
        spi: inferredSpi,
        earnedValue: null,
        actualCost: null,
        plannedValue: null,
        progressPct: entry.forecastCompletion || '—',
        budgetHealth: 'ON_BUDGET',
        scheduleHealth: String(entry.delayRisk || '').toLowerCase().includes('high') ? 'DELAYED' : 'ON_SCHEDULE',
        overallStatus: parsedHealth.isHealthy ? 'OPTIMAL' : 'ATTENTION_REQUIRED',
        isCustom: true,
      };
    });

  const rows = [...extraEntries, ...projectRows];

  const avgHealth =
    rows.length > 0
      ? Number((rows.reduce((sum, r) => sum + (Number(r.healthScore) || 0), 0) / rows.length).toFixed(1))
      : 0;

  const avgCpi =
    rows.length > 0
      ? Number((rows.reduce((sum, r) => sum + (Number(r.cpi) || 0), 0) / rows.length).toFixed(2))
      : 1.0;

  const avgSpi =
    rows.length > 0
      ? Number((rows.reduce((sum, r) => sum + (Number(r.spi) || 0), 0) / rows.length).toFixed(2))
      : 1.0;

  const totalEarnedValue = rows.reduce((sum, r) => sum + (Number(r.earnedValue) || 0), 0);
  const totalActualCost = rows.reduce((sum, r) => sum + (Number(r.actualCost) || 0), 0);

  return {
    rows,
    avgHealth,
    avgCpi,
    avgSpi,
    totalEarnedValue,
    totalActualCost,
  };
}

