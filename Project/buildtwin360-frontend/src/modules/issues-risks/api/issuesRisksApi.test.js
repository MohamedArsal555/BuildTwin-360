import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/apiClient', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

import { apiClient } from '@/lib/apiClient';
import { getSeverityBadge, getStatusBadge, issuesRisksApi } from './issuesRisksApi';

describe('Issues & Risks Module Validation & Workflow API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('strips ALL filter sentinels and forwards valid query filters', async () => {
    apiClient.get.mockResolvedValue({ data: { data: [{ id: 1, title: 'Slab Crack' }] } });

    const res = await issuesRisksApi.getIssuesByProject(2, {
      type: 'ALL',
      status: 'OPEN',
      severity: 'CRITICAL',
    });

    expect(apiClient.get).toHaveBeenCalledWith('/project-issues/project/2', {
      params: { status: 'OPEN', severity: 'CRITICAL' },
    });
    expect(res).toHaveLength(1);
  });

  it('forwards resolveBlocker optional resolutionNotes correctly', async () => {
    apiClient.post.mockResolvedValue({ data: { data: { id: 8, resolved: true } } });

    await issuesRisksApi.resolveBlocker(8, 'Pump installed');
    expect(apiClient.post).toHaveBeenCalledWith('/issues/8/resolve', {
      resolutionNotes: 'Pump installed',
    });

    await issuesRisksApi.resolveBlocker(8);
    expect(apiClient.post).toHaveBeenCalledWith('/issues/8/resolve', {});
  });

  it('resolves distinct badge styles for severity and workflow status values', () => {
    expect(getSeverityBadge('CRITICAL')).toContain('text-red-600');
    expect(getSeverityBadge('HIGH')).toContain('text-orange-600');
    expect(getSeverityBadge('LOW')).toContain('text-green-700');

    expect(getStatusBadge('OPEN')).toContain('text-red-600');
    expect(getStatusBadge('CLOSED')).toContain('text-emerald-700');
  });
});

