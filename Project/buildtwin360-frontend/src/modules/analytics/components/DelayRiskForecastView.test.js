import { describe, it, expect } from 'vitest';
import { buildDelayRiskTelemetry } from '../utils/delayRiskTelemetry';

describe('buildDelayRiskTelemetry', () => {
  it('computes high/moderate delay risk, handover slip, and risk drivers from overdue work packages and open blockers', () => {
    const telemetry = buildDelayRiskTelemetry({
      project: {
        id: 1,
        name: 'Ashok Grandeur',
        status: 'ACTIVE',
        plannedStartDate: '2026-09-01',
        plannedEndDate: '2028-06-30',
      },
      analytics: {
        spi: 0.13,
        scheduleHealth: 'DELAYED',
        activeBlockersCount: 2,
      },
      packages: [
        {
          id: 1,
          code: 'WP-CIV-01',
          name: 'Substructure',
          status: 'COMPLETED',
          plannedEndDate: '2027-04-30',
          progressPercentage: 100,
        },
        {
          id: 5,
          code: 'WP-PLB-01',
          name: 'Plumbing',
          status: 'ON_HOLD',
          plannedEndDate: '2026-10-31',
          progressPercentage: 0,
        },
      ],
      issues: [
        { id: 10, type: 'NCR', status: 'OPEN', severity: 'HIGH' },
        { id: 11, type: 'BLOCKER', status: 'IN_PROGRESS', severity: 'CRITICAL' },
      ],
      todayIso: '2026-11-10',
    });

    expect(telemetry.delayedCount).toBe(1);
    expect(telemetry.estimatedSlipDays).toBe(10);
    expect(telemetry.forecastHandover).toBe('2028-07-10');
    expect(telemetry.activeBlockersCount).toBe(2);
    expect(telemetry.riskScore).toBeGreaterThanOrEqual(55);
    expect(telemetry.drivers.length).toBeGreaterThan(0);
    expect(telemetry.curveData).toHaveLength(6);
    const forecastVals = telemetry.curveData.map((d) => d.forecast).filter((v) => v !== null);
    for (let i = 1; i < forecastVals.length; i++) {
      expect(forecastVals[i]).toBeGreaterThanOrEqual(forecastVals[i - 1]);
    }
  });

  it('computes low risk and on-target handover when project is on schedule with zero blockers', () => {
    const telemetry = buildDelayRiskTelemetry({
      project: {
        id: 2,
        name: 'Shollinganallur House Renovation',
        status: 'PLANNED',
        plannedStartDate: '2026-10-09',
        plannedEndDate: '2026-10-20',
      },
      analytics: {
        spi: 1.0,
        scheduleHealth: 'ON_SCHEDULE',
        activeBlockersCount: 0,
      },
      packages: [],
      issues: [],
      todayIso: '2026-11-10',
    });

    expect(telemetry.delayedCount).toBe(0);
    expect(telemetry.estimatedSlipDays).toBe(0);
    expect(telemetry.forecastHandover).toBe('2026-10-20');
    expect(telemetry.riskTier).toBe('Low Risk');
    expect(telemetry.drivers).toEqual([]);
  });
});
