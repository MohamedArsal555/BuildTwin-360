import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/apiClient', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

import { apiClient } from '@/lib/apiClient';
import {
  costAnalyticsApi,
  costControlApi,
  costSyncApi,
  costTransactionApi,
  costVarianceApi,
} from './costControlApi';

describe('Cost Control Module API Validation & Normalization', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('normalizes numeric projectId, baselineAmount, allocatedAmount, and optional revisedAmount on budget create', async () => {
    apiClient.post.mockResolvedValue({ data: { data: { id: 10, head: 'MATERIAL' } } });

    const created = await costControlApi.create({
      projectId: '2',
      costHead: 'MATERIAL',
      allocatedAmount: '250000',
      revisedAmount: '',
    });

    expect(apiClient.post).toHaveBeenCalledWith('/costs/budgets', expect.objectContaining({
      projectId: 2,
      costHead: 'MATERIAL',
      baselineAmount: 250000,
      allocatedAmount: 250000,
      revisedAmount: null,
    }));
    expect(created).toEqual({ id: 10, head: 'MATERIAL' });
  });

  it('validates and maps revision authorization payload with numeric coercion and default approver', async () => {
    apiClient.put.mockResolvedValue({ data: { data: { id: 5, revisedAmount: 300000 } } });

    await costControlApi.authorizeRevision(5, {
      newAllocatedAmount: '300000',
      reason: 'Steel price escalation',
    });

    expect(apiClient.put).toHaveBeenCalledWith('/costs/budgets/5/revision', {
      revisedAmount: 300000,
      revisionReason: 'Steel price escalation',
      approvedBy: 'Project Manager',
    });
  });

  it('unwraps non-array budget list responses safely as empty arrays', async () => {
    apiClient.get.mockResolvedValue({ data: { data: null } });

    const list = await costControlApi.list(1);
    expect(list).toEqual([]);
  });

  it('routes EVM, sync, transaction, and variance endpoints correctly', async () => {
    apiClient.get.mockResolvedValue({ data: { data: { costPerformanceIndex: 1.02 } } });
    apiClient.post.mockResolvedValue({ data: { data: { synced: true } } });

    const evm = await costAnalyticsApi.evm(3);
    const sync = await costSyncApi.syncAll(3);
    await costVarianceApi.getOverruns(3);
    await costTransactionApi.list(3);

    expect(apiClient.get).toHaveBeenCalledWith('/costs/evm/project/3', { params: {} });
    expect(apiClient.post).toHaveBeenCalledWith('/costs/actual/sync/3');
    expect(apiClient.get).toHaveBeenCalledWith('/costs/overruns/project/3');
    expect(apiClient.get).toHaveBeenCalledWith('/costs/transactions/project/3');
    expect(evm.costPerformanceIndex).toBe(1.02);
    expect(sync.synced).toBe(true);
  });
});

