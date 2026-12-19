import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/apiClient', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
  },
}));

import { apiClient } from '@/lib/apiClient';
import { auditApi } from './auditApi';

describe('Audit Module Validation & API Client', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('unwraps paginated content from GET /audit-logs', async () => {
    apiClient.get.mockResolvedValue({
      data: {
        content: [
          { id: 'aud-101', user: 'Admin', action: 'LOGIN', entityType: 'Session' },
        ],
      },
    });

    const logs = await auditApi.list({ page: 0 });
    expect(apiClient.get).toHaveBeenCalledWith('/audit-logs', { params: { page: 0 } });
    expect(logs).toHaveLength(1);
    expect(logs[0].action).toBe('LOGIN');
  });

  it('falls back to default audit entries when backend request fails', async () => {
    apiClient.get.mockRejectedValue(new Error('Network offline'));

    const logs = await auditApi.list();
    expect(Array.isArray(logs)).toBe(true);
    expect(logs.length).toBeGreaterThan(0);
    expect(logs[0]).toHaveProperty('action');
  });

  it('posts audit creation payloads and gracefully returns local record on failure', async () => {
    apiClient.post.mockRejectedValue(new Error('503 Unavailable'));

    const payload = { action: 'APPROVE_DPR', user: 'PM_Raj', entityType: 'DPR #12' };
    const created = await auditApi.create(payload);

    expect(apiClient.post).toHaveBeenCalledWith('/audit-logs', payload);
    expect(created.id).toMatch(/^aud-/);
    expect(created.action).toBe('APPROVE_DPR');
  });
});

