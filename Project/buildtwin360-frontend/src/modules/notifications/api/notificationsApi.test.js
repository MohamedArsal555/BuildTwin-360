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
import { notificationsApi } from './notificationsApi';

describe('Notifications Module API & Validation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('routes project-scoped queries vs inbox queries and returns empty array on failure', async () => {
    apiClient.get.mockResolvedValueOnce({ data: { data: { content: [{ id: 1, title: 'Low Stock' }] } } });

    const projAlerts = await notificationsApi.list({ projectId: 2, type: 'LOW_STOCK' });
    expect(apiClient.get).toHaveBeenCalledWith('/notifications/project/2', {
      params: { type: 'LOW_STOCK' },
    });
    expect(projAlerts).toHaveLength(1);

    apiClient.get.mockRejectedValueOnce(new Error('500 Server Error'));
    const fallback = await notificationsApi.list();
    expect(fallback).toEqual([]);
  });

  it('normalizes notification payload defaults and numeric foreign keys on create', async () => {
    apiClient.post.mockResolvedValue({ data: { data: { id: 44 } } });

    await notificationsApi.create({
      projectId: '3',
      message: 'Steel stock dropped below minimum safety buffer at Store B',
      referenceId: '18',
    });

    expect(apiClient.post).toHaveBeenCalledWith('/notifications/send', {
      projectId: 3,
      recipientUsername: 'admin',
      targetRole: null,
      title: 'Steel stock dropped below minimum safety buffer at',
      message: 'Steel stock dropped below minimum safety buffer at Store B',
      notificationType: 'GENERAL_INFO',
      priority: 'HIGH',
      channel: 'IN_APP',
      referenceModule: null,
      referenceId: 18,
    });
  });

  it('marks notifications read and archives cleanly', async () => {
    apiClient.put.mockResolvedValue({ data: { data: { status: 'READ' } } });

    await notificationsApi.markAsRead(12);
    await notificationsApi.markAllAsRead('eng_raj');
    await notificationsApi.archive(12);

    expect(apiClient.put).toHaveBeenNthCalledWith(1, '/notifications/12/read');
    expect(apiClient.put).toHaveBeenNthCalledWith(2, '/notifications/inbox/eng_raj/read-all');
    expect(apiClient.put).toHaveBeenNthCalledWith(3, '/notifications/12/archive');
  });
});

