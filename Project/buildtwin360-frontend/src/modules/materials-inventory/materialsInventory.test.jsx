import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

vi.mock('@/lib/apiClient', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

import { apiClient } from '@/lib/apiClient';
import { MaterialFormModal } from './components/MaterialFormModal';
import { MaterialsInventoryListPage } from './pages/MaterialsInventoryListPage';
import { UNIT_LABEL_MAP } from './api/materialsInventoryApi';

function renderWithQuery(ui) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

describe('Materials & Inventory Module Validation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('exposes complete material unit label mappings', () => {
    expect(UNIT_LABEL_MAP.BAGS).toBe('Bags');
    expect(UNIT_LABEL_MAP.CU_M).toBe('m³');
    expect(UNIT_LABEL_MAP.TONNES).toBe('Tonnes');
  });

  it('validates required SKU, name, category, and positive standardRate in MaterialFormModal', async () => {
    renderWithQuery(<MaterialFormModal open={true} onClose={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: /Create Material/i }));

    expect(await screen.findByText('Material code is required.')).toBeInTheDocument();
    expect(screen.getByText('Material name is required.')).toBeInTheDocument();
    expect(screen.getByText('Category is required.')).toBeInTheDocument();
    expect(screen.getByText('Standard rate is required.')).toBeInTheDocument();

    // Test invalid code pattern and non-positive rate
    fireEvent.change(screen.getByLabelText(/Material SKU Code/i), { target: { value: 'BAD CODE!' } });
    fireEvent.change(screen.getByLabelText(/Material Name/i), { target: { value: 'OPC 53 Cement' } });
    fireEvent.change(screen.getByLabelText(/Standard Rate/i), { target: { value: '0' } });

    fireEvent.click(screen.getByRole('button', { name: /Create Material/i }));

    expect(
      await screen.findByText('Code can only contain letters, numbers, hyphens, and underscores.')
    ).toBeInTheDocument();
    expect(screen.getByText('Rate must be positive.')).toBeInTheDocument();
  });

  it('uppercases SKU code and sends numeric rate & reorderLevel when valid', async () => {
    apiClient.post.mockResolvedValue({
      data: { id: 99, materialCode: 'MAT-CEM-53', name: 'OPC 53 Cement' },
    });
    const onSuccess = vi.fn();

    renderWithQuery(<MaterialFormModal open={true} onClose={vi.fn()} onSuccess={onSuccess} />);

    fireEvent.change(screen.getByLabelText(/Material SKU Code/i), { target: { value: 'mat-cem-53' } });
    fireEvent.change(screen.getByLabelText(/Material Name/i), { target: { value: '  OPC 53 Cement  ' } });

    const categorySelect = screen.getByDisplayValue('Select Category...');
    fireEvent.change(categorySelect, { target: { value: 'CEMENT' } });

    fireEvent.change(screen.getByLabelText(/Standard Rate/i), { target: { value: '410.5' } });
    fireEvent.change(screen.getByLabelText(/Reorder Threshold/i), { target: { value: '50' } });

    fireEvent.click(screen.getByRole('button', { name: /Create Material/i }));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        '/materials',
        expect.objectContaining({
          materialCode: 'MAT-CEM-53',
          name: 'OPC 53 Cement',
          category: 'CEMENT',
          standardRate: 410.5,
          reorderLevel: 50,
        })
      );
    });
    expect(onSuccess).toHaveBeenCalled();
  });

  it('excludes the Depletion, Wastage & Shortage Intelligence tab and section from MaterialsInventoryListPage', async () => {
    apiClient.get.mockResolvedValue({ data: [] });

    renderWithQuery(<MaterialsInventoryListPage />);

    expect(await screen.findByText('Master Catalog')).toBeInTheDocument();
    expect(screen.getByText('Material Requests')).toBeInTheDocument();
    expect(screen.getByText('Stock Ledger')).toBeInTheDocument();
    expect(screen.getByText('Stock Audit')).toBeInTheDocument();
    expect(
      screen.queryByText(/Depletion, Wastage & Shortage Intelligence/i)
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Advanced Depletion, Wastage & Shortage Risk Suite/i)
    ).not.toBeInTheDocument();
  });
});

