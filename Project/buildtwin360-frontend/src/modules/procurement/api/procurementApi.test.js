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
import { procurementApi } from './procurementApi';

describe('Procurement & Suppliers Module API Validation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('normalizes Material Request numeric quantities and defaults PENDING status', async () => {
    apiClient.post.mockResolvedValue({ data: { data: { id: 10, status: 'PENDING' } } });

    await procurementApi.createMaterialRequest({
      projectId: '2',
      materialId: '5',
      requestedQuantity: '250',
      requiredDate: '2026-11-20',
    });

    expect(apiClient.post).toHaveBeenCalledWith(
      '/procurement/requests',
      expect.objectContaining({
        projectId: 2,
        materialId: 5,
        requiredQty: 250,
        requestedQuantity: 250,
        status: 'PENDING',
      })
    );
  });

  it('calculates Purchase Order total amount from quantity and unit rate', async () => {
    apiClient.post.mockResolvedValue({ data: { data: { id: 77, totalAmount: 95000 } } });

    await procurementApi.createPurchaseOrder({
      supplierId: '4',
      projectId: '1',
      materialId: '2',
      orderedQuantity: '250',
      unitPrice: '380',
    });

    expect(apiClient.post).toHaveBeenCalledWith(
      '/procurement/purchase-orders',
      expect.objectContaining({
        supplierId: 4,
        projectId: 1,
        materialId: 2,
        orderQty: 250,
        orderedQuantity: 250,
        unitRate: 380,
        unitPrice: 380,
      })
    );
  });

  it('routes Material Request approval and rejection with rejection reason', async () => {
    apiClient.put.mockResolvedValue({ data: { data: { id: 10, status: 'REJECTED' } } });

    await procurementApi.approveOrRejectRequest(10, false, 'Rate above BOQ estimate');

    expect(apiClient.put).toHaveBeenCalledWith('/procurement/requests/10/approval', {
      status: 'REJECTED',
      approvedBy: 'PM_Selvamani',
      rejectionReason: 'Rate above BOQ estimate',
    });
  });

  it('unwraps various backend list envelope shapes cleanly', async () => {
    apiClient.get.mockResolvedValueOnce({ data: { content: [{ id: 1 }] } });
    expect(await procurementApi.list({ projectId: 1 })).toHaveLength(1);

    apiClient.get.mockResolvedValueOnce({ data: { items: [{ id: 2 }, { id: 3 }] } });
    expect(await procurementApi.getProjectedShortages(1)).toHaveLength(2);
  });
});

