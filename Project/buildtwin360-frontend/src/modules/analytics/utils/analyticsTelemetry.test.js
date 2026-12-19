import { describe, it, expect } from 'vitest';
import { buildQualityNcrTelemetry } from './qualityNcrTelemetry';
import {
  buildPortfolioHealthSummary,
  cleanHealthIndexValue,
  formatCurrencyCompact,
} from './projectHealthTelemetry';

describe('buildQualityNcrTelemetry', () => {
  it('computes real incident counts, pass rate, and chart series from project issues', () => {
    const telemetry = buildQualityNcrTelemetry({
      issues: [
        { id: 1, issueType: 'NCR', severity: 'CRITICAL', status: 'OPEN' },
        { id: 2, issueType: 'SNAG', severity: 'HIGH', status: 'IN_PROGRESS' },
        { id: 3, issueType: 'NCR', severity: 'LOW', status: 'CLOSED' },
        { id: 4, issueType: 'BLOCKER', severity: 'CRITICAL', status: 'CLOSED' },
      ],
      summary: { totalIssues: 4, ncrCount: 2, snagCount: 1, blockerCount: 1 },
      overdueIssues: [{ id: 1 }],
    });

    expect(telemetry.total).toBe(4);
    expect(telemetry.activeOpenCount).toBe(2);
    expect(telemetry.criticalCount).toBe(1);
    expect(telemetry.overdueCount).toBe(1);
    expect(telemetry.passRate).toBe(50);
    expect(telemetry.typeChartData.map((d) => d.name)).toEqual(['NCR', 'Snag', 'Blocker']);

    const criticalRow = telemetry.severityChartData.find((r) => r.severity === 'Critical');
    expect(criticalRow).toEqual({ severity: 'Critical', Open: 1, InProgress: 0, Closed: 1 });
  });
});

describe('buildPortfolioHealthSummary & formatters', () => {
  it('strips color name suffixes cleanly and formats compact currency', () => {
    expect(cleanHealthIndexValue('78.7 / 100 (Amber)')).toEqual({
      label: '78.7 / 100',
      numericScore: 78.7,
      isHealthy: false,
    });
    expect(cleanHealthIndexValue('86.2 / 100 (Green)')).toEqual({
      label: '86.2 / 100',
      numericScore: 86.2,
      isHealthy: true,
    });
    expect(formatCurrencyCompact(31500000)).toBe('₹3.15 Cr');
    expect(formatCurrencyCompact(4061805)).toBe('₹40.62 L');
  });

  it('merges live projects with analytics and EVM snapshots', () => {
    const result = buildPortfolioHealthSummary({
      projects: [
        { id: 1, code: 'PADUR-AG-01', name: 'Ashok Grandeur', status: 'ACTIVE' },
        { id: 2, code: 'PRJ-003', name: 'Shollinganallur', status: 'PLANNED' },
      ],
      analyticsByProject: {
        1: { compositeHealthScore: 75, budgetHealth: 'ON_BUDGET', scheduleHealth: 'DELAYED', overallHealthStatus: 'GOOD' },
        2: { compositeHealthScore: 85, budgetHealth: 'ON_BUDGET', scheduleHealth: 'ON_SCHEDULE', overallHealthStatus: 'OPTIMAL' },
      },
      evmByProject: {
        1: { costPerformanceIndex: 1.0, schedulePerformanceIndex: 0.13, earnedValue: 4061805, actualCost: 4061805 },
        2: { costPerformanceIndex: 1.0, schedulePerformanceIndex: 1.0, earnedValue: 100000, actualCost: 100000 },
      },
      customEntries: [
        { id: 'an-001', project: 'Mock Row', healthIndex: '78.7 / 100', isUserAdded: false },
      ],
    });

    expect(result.rows).toHaveLength(2);
    expect(result.avgHealth).toBe(80);
    expect(result.totalEarnedValue).toBe(4161805);
  });
});

