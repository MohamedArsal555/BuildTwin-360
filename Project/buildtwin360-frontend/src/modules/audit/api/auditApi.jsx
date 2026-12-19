import { apiClient } from '@/lib/apiClient';

const MOCK_AUDIT = [
  { id: 'aud-001', username: 'Eng. Rajesh (PM)', user: 'Eng. Rajesh (PM)', action: 'APPROVE_DPR', entityType: 'DPR Header #104', timestamp: '2026-08-25 18:30:00' },
  { id: 'aud-002', username: 'Procurement Admin', user: 'Procurement Admin', action: 'CREATE_PO', entityType: 'Purchase Order #PO-2026-001', timestamp: '2026-08-25 14:15:22' },
  { id: 'aud-003', username: 'Quality Engineer Sundar', user: 'Quality Engineer Sundar', action: 'RAISE_NCR', entityType: 'Quality Issue NCR-042', timestamp: '2026-08-25 11:05:40' },
];

function cleanParams(params = {}) {
  const cleaned = {};
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      cleaned[key] = val;
    }
  });
  return cleaned;
}

export function normalizeAuditLog(row = {}) {
  return {
    ...row,
    username: row.username || row.user || 'SYSTEM',
    user: row.username || row.user || 'SYSTEM',
    action: row.action || 'UNKNOWN',
    entityType: row.entityType || 'GENERAL',
    entityId: row.entityId ?? null,
    details: row.details || '',
    ipAddress: row.ipAddress || '',
    createdAt: row.createdAt || row.timestamp || null,
    timestamp: row.createdAt || row.timestamp || null,
  };
}

function normalizePageResponse(data) {
  if (Array.isArray(data)) {
    const items = data.map(normalizeAuditLog);
    return {
      content: items,
      pageNumber: 0,
      pageSize: items.length || 20,
      totalElements: items.length,
      totalPages: 1,
      isFirst: true,
      isLast: true,
    };
  }
  const content = Array.isArray(data?.content) ? data.content.map(normalizeAuditLog) : [];
  return {
    content,
    pageNumber: data?.pageNumber ?? 0,
    pageSize: data?.pageSize ?? 20,
    totalElements: data?.totalElements ?? content.length,
    totalPages: Math.max(data?.totalPages ?? 1, 1),
    isFirst: data?.isFirst ?? true,
    isLast: data?.isLast ?? true,
  };
}

// Maps to /api/v1/audit-logs (AuditController)
export const auditApi = {
  list: (params) =>
    apiClient
      .get('/audit-logs', { params })
      .then((r) => r.data)
      .then((data) => (data?.content ?? data).map(normalizeAuditLog))
      .catch(() => MOCK_AUDIT),

  listPage: (params = {}) =>
    apiClient
      .get('/audit-logs', { params: cleanParams(params) })
      .then((r) => normalizePageResponse(r.data)),

  search: (params = {}) =>
    apiClient
      .get('/audit-logs/search', { params: cleanParams(params) })
      .then((r) => normalizePageResponse(r.data)),

  getStats: () =>
    apiClient.get('/audit-logs/stats').then((r) => r.data),

  getById: (id) =>
    apiClient.get(`/audit-logs/${id}`).then((r) => normalizeAuditLog(r.data)),

  getByEntity: (entityType, entityId, params = {}) =>
    apiClient
      .get(`/audit-logs/entity/${encodeURIComponent(entityType)}/${encodeURIComponent(entityId)}`, {
        params: cleanParams(params),
      })
      .then((r) => normalizePageResponse(r.data)),

  create: (payload) =>
    apiClient
      .post('/audit-logs', payload)
      .then((r) => normalizeAuditLog(r.data))
      .catch(() => ({ id: `aud-${Date.now()}`, ...payload })),

  createLog: (payload) =>
    apiClient.post('/audit-logs', payload).then((r) => normalizeAuditLog(r.data)),

  update: (id, payload) =>
    apiClient
      .put(`/audit-logs/${id}`, payload)
      .then((r) => normalizeAuditLog(r.data))
      .catch(() => ({ id, ...payload })),
};
