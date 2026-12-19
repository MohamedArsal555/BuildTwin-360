import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

vi.mock('@/lib/apiClient', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  },
}));

import { apiClient } from '@/lib/apiClient';
import { useToastStore } from '@/design-system/components/Toast/Toast';
import { documentsApi } from './api/documentsApi';
import { getDocumentFile, storeDocumentFile } from './utils/documentStorage';
import { DocumentUploadModal } from './components/DocumentUploadModal';

describe('Documents Module Validation & Storage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useToastStore.setState({ toasts: [] });
  });

  it('encodes category filter on list and falls back to empty array on error', async () => {
    apiClient.get.mockResolvedValueOnce({ data: { data: [{ id: 1, title: 'Grid Plan' }] } });
    const docs = await documentsApi.list({ projectId: 2, category: 'SITE PHOTO' });
    expect(apiClient.get).toHaveBeenCalledWith('/documents/project/2/category/SITE%20PHOTO');
    expect(docs).toHaveLength(1);

    apiClient.get.mockRejectedValueOnce(new Error('Timeout'));
    expect(await documentsApi.list({ projectId: 2 })).toEqual([]);
  });

  it('applies document creation defaults and trims whitespace', async () => {
    apiClient.post.mockResolvedValue({ data: { data: { id: 9, title: 'Structural CAD' } } });

    await documentsApi.create({
      projectId: '2',
      title: '  Structural CAD  ',
      version: ' v2.1 ',
      uploadedBy: '  Architect ',
    });

    expect(apiClient.post).toHaveBeenCalledWith('/documents', {
      projectId: 2,
      title: 'Structural CAD',
      category: 'DRAWING',
      version: 'v2.1',
      objectUrl: 'https://storage.buildtwin.local/documents/sample-doc.pdf',
      status: 'ACTIVE',
      uploadedBy: 'Architect',
    });
  });

  it('rejects null key in documentStorage and stores valid in-memory Blob files', async () => {
    expect(await storeDocumentFile('', new Blob(['pdf']))).toBe(false);
    expect(await getDocumentFile(null)).toBeNull();

    const file = new Blob(['blueprint-bytes'], { type: 'application/pdf' });
    const ok = await storeDocumentFile('doc-key-1', file);
    expect(ok).toBe(true);
    expect(await getDocumentFile('doc-key-1')).toBe(file);
  });

  it('blocks DocumentUploadModal submission when document title is empty', async () => {
    const onSubmit = vi.fn();
    render(
      <DocumentUploadModal
        open={true}
        onClose={vi.fn()}
        selectedProjectId={2}
        projects={[{ id: 2, code: 'PRJ-003', name: 'Shollinganallur' }]}
        onSubmit={onSubmit}
      />
    );

    const submitBtn = screen.getByRole('button', { name: /upload|save|submit|add/i });
    fireEvent.click(submitBtn);

    expect(await screen.findByText('Document title is required')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
    await waitFor(() => {
      const toasts = useToastStore.getState().toasts;
      expect(toasts.some((t) => /title is required/i.test(t.message))).toBe(true);
    });
  });
});
