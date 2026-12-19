import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/apiClient', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

import { apiClient } from '@/lib/apiClient';
import { qualityApi } from './qualityApi';

describe('Quality & NCR Module Validation & API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('strips ALL sentinels and passes targeted filters on list()', async () => {
    apiClient.get.mockResolvedValue({ data: { data: [{ id: 1, issueType: 'NCR' }] } });

    const issues = await qualityApi.list({
      projectId: 2,
      status: 'OPEN',
      severity: 'ALL',
      issueType: 'NCR',
    });

    expect(apiClient.get).toHaveBeenCalledWith('/quality/issues/project/2', {
      params: { status: 'OPEN', issueType: 'NCR' },
    });
    expect(issues).toHaveLength(1);
  });

  it('uses PATCH status endpoint when status is supplied on update() vs PUT otherwise', async () => {
    apiClient.patch.mockResolvedValue({ data: { data: { id: 5, status: 'IN_PROGRESS' } } });
    apiClient.put.mockResolvedValue({ data: { data: { id: 5, title: 'Updated' } } });

    await qualityApi.update(5, { status: 'IN_PROGRESS' });
    expect(apiClient.patch).toHaveBeenCalledWith('/quality/issues/5/status', null, {
      params: { status: 'IN_PROGRESS' },
    });

    await qualityApi.update(5, { title: 'Updated' });
    expect(apiClient.put).toHaveBeenCalledWith('/quality/issues/5', { title: 'Updated' });
  });

  it('normalizes resolve() and verify() audit payloads with required defaults', async () => {
    apiClient.post.mockResolvedValue({ data: { data: { ok: true } } });

    await qualityApi.resolve(11, { rectificationNotes: 'Re-grouted', rectifiedBy: 'Foreman_A' });
    expect(apiClient.post).toHaveBeenNthCalledWith(1, '/quality/issues/11/resolve', {
      resolutionNotes: 'Re-grouted',
      resolvedBy: 'Foreman_A',
      rectificationPhotoUrl: null,
    });

    await qualityApi.verify(11, { approved: 1, verificationNotes: 'Cube passed' });
    expect(apiClient.post).toHaveBeenNthCalledWith(2, '/quality/issues/11/verify', {
      approved: true,
      verifiedBy: 'QA Lead',
      remarks: 'Cube passed',
    });
  });
});

