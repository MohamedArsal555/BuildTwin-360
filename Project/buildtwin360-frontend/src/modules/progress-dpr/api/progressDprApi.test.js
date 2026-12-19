import { describe, it, expect, beforeEach } from 'vitest';
import { progressDprApi } from './progressDprApi';

describe('DPR Project Isolation & Scoping API', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('scopes fallback DPRs strictly to Project 1', async () => {
    const proj1Dprs = await progressDprApi.list(1);
    expect(proj1Dprs.length).toBeGreaterThan(0);
    proj1Dprs.forEach((dpr) => {
      expect(Number(dpr.projectId)).toBe(1);
    });

    // Querying project 2 with no backend seeded DPRs should return empty array, NOT project 1 DPRs!
    const proj2Dprs = await progressDprApi.list(2);
    expect(proj2Dprs).toEqual([]);
  });

  it('saves new DPR exclusively to the active project', async () => {
    const payload = {
      reportDate: '2026-11-05',
      siteName: 'Greenfield Towers - OMR (Tower A)',
      activity: 'Basement foundation footing concrete pour',
      quantities: [{ workDescription: 'RMC M30', completedQuantity: 24, unit: 'm3' }],
      status: 'SUBMITTED',
      submittedBy: 'Site Engineer',
    };

    // Create DPR for Project 2
    const created = await progressDprApi.create(payload, 2);
    expect(Number(created.projectId)).toBe(2);
    expect(created.siteName).toBe('Greenfield Towers - OMR (Tower A)');

    // Verify it appears in Project 2's list
    const proj2List = await progressDprApi.list(2);
    expect(proj2List.some((d) => String(d.id) === String(created.id))).toBe(true);

    // Verify it DOES NOT appear in Project 1's list
    const proj1List = await progressDprApi.list(1);
    expect(proj1List.some((d) => String(d.id) === String(created.id))).toBe(false);
  });

  it('keeps DPRs separated when switching and submitting across multiple different projects', async () => {
    // Add DPR under Project 1
    const p1Payload = {
      projectId: 1,
      reportDate: '2026-11-05',
      siteName: 'Ashok Grandeur - Padur',
      activity: 'Level 4 slab reinforcement inspection',
      status: 'SUBMITTED',
      submittedBy: 'Ashok Engineer',
    };
    const p1Created = await progressDprApi.create(p1Payload, 1);

    // Add DPR under Project 3
    const p3Payload = {
      projectId: 3,
      reportDate: '2026-11-05',
      siteName: 'Shollinganallur Villa Renovation',
      activity: 'External boundary wall plastering',
      status: 'DRAFT',
      submittedBy: 'Villa Supervisor',
    };
    const p3Created = await progressDprApi.create(p3Payload, 3);

    // Fetch lists
    const list1 = await progressDprApi.list(1);
    const list2 = await progressDprApi.list(2);
    const list3 = await progressDprApi.list(3);

    // Assert Project 1 list contains p1Created, but not p3Created
    expect(list1.some((d) => String(d.id) === String(p1Created.id))).toBe(true);
    expect(list1.some((d) => String(d.id) === String(p3Created.id))).toBe(false);

    // Assert Project 3 list contains p3Created, but not p1Created
    expect(list3.some((d) => String(d.id) === String(p3Created.id))).toBe(true);
    expect(list3.some((d) => String(d.id) === String(p1Created.id))).toBe(false);

    // Assert Project 2 list contains neither
    expect(list2.some((d) => String(d.id) === String(p1Created.id))).toBe(false);
    expect(list2.some((d) => String(d.id) === String(p3Created.id))).toBe(false);
  });
});

