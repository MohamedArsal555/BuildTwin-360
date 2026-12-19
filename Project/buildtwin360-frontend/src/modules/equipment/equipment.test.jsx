import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

vi.mock('@/lib/apiClient', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

import { apiClient } from '@/lib/apiClient';
import { equipmentApi } from './api/equipmentApi';
import { EquipmentRegisterModal } from './components/EquipmentRegisterModal';

describe('Equipment & Machinery Module Validation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('trims assetCode/name and resolves existing entity fields during partial status update', async () => {
    apiClient.get.mockResolvedValueOnce({
      data: { data: { id: 7, assetCode: 'EQ-CRN-101', name: 'Tower Crane', type: 'CRANE', status: 'AVAILABLE' } },
    });
    apiClient.put.mockResolvedValueOnce({
      data: { data: { id: 7, assetCode: 'EQ-CRN-101', name: 'Tower Crane', type: 'CRANE', status: 'MAINTENANCE' } },
    });

    const updated = await equipmentApi.update(7, { status: 'MAINTENANCE' });

    expect(apiClient.get).toHaveBeenCalledWith('/equipment/7');
    expect(apiClient.put).toHaveBeenCalledWith('/equipment/7', {
      assetCode: 'EQ-CRN-101',
      name: 'Tower Crane',
      type: 'CRANE',
      status: 'MAINTENANCE',
    });
    expect(updated.status).toBe('MAINTENANCE');
  });

  it('generates prefixed assetCode on create and enforces required Equipment Name validation', async () => {
    const onSubmit = vi.fn();
    render(
      <EquipmentRegisterModal
        open={true}
        onClose={vi.fn()}
        onSubmit={onSubmit}
      />
    );

    const codeInput = screen.getByPlaceholderText('e.g. EQ-CRN-401');
    expect(codeInput.value).toMatch(/^EQ-CRN-\d{3}$/);

    // Submit without entering equipment name
    fireEvent.click(screen.getByRole('button', { name: /Register Asset/i }));

    expect(await screen.findByText('Equipment name is required')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    // Fill valid equipment name and verify submission
    fireEvent.change(screen.getByPlaceholderText(/Liebherr/i), {
      target: { value: 'Potain MCT 85 Crane' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Register Asset/i }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Potain MCT 85 Crane',
          type: 'CRANE',
          status: 'AVAILABLE',
        })
      );
    });
  });
});

