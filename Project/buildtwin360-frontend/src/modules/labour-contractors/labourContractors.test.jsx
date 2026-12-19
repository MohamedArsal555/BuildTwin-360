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
import { useToastStore } from '@/design-system/components/Toast/Toast';
import { ProductivityCalculatorModal } from './components/ProductivityCalculatorModal';
import { DailyLabourFormModal } from './components/DailyLabourFormModal';

describe('Labour & Contractors Module Validation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useToastStore.setState({ toasts: [] });
  });

  it('validates positive quantity and hours in ProductivityCalculatorModal and falls back cleanly on API failure', async () => {
    apiClient.post.mockRejectedValue(new Error('Offline'));

    render(<ProductivityCalculatorModal open={true} onClose={vi.fn()} />);

    const qtyInput = screen.getByPlaceholderText('e.g. 100');
    const hrsInput = screen.getByPlaceholderText('e.g. 80');

    // Invalid quantity (<= 0) should trigger warning toast and skip calculation
    fireEvent.change(qtyInput, { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: /Calculate Metrics/i }));

    expect(
      useToastStore.getState().toasts.some((t) => /valid completed quantity greater than 0/i.test(t.message))
    ).toBe(true);

    // Valid values should calculate outputRate (200 / 100 = 2.0000 -> OPTIMAL)
    fireEvent.change(qtyInput, { target: { value: '200' } });
    fireEvent.change(hrsInput, { target: { value: '100' } });
    fireEvent.click(screen.getByRole('button', { name: /Calculate Metrics/i }));

    expect(await screen.findByText('Calculated Productivity')).toBeInTheDocument();
    expect(screen.getByText('2.000')).toBeInTheDocument();
  });

  it('validates minimum worker headcount and submits structured daily labour log', async () => {
    const onSubmit = vi.fn();
    render(
      <DailyLabourFormModal
        open={true}
        onClose={vi.fn()}
        onSubmit={onSubmit}
        contractors={[
          { id: 2, companyName: 'Sri Lakshmi Steel', tradeSpecialization: 'STEEL_FIXER', contractorCode: 'CTR-02' },
        ]}
      />
    );

    const headcountInput = screen.getByPlaceholderText('15');
    fireEvent.change(headcountInput, { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: /Log Daily Attendance/i }));

    expect(await screen.findByText('Minimum 1 worker deployed')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.change(headcountInput, { target: { value: '12' } });
    fireEvent.click(screen.getByRole('button', { name: /Log Daily Attendance/i }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          contractorId: 2,
          tradeCategory: 'STEEL_FIXER',
          headcount: 12,
        })
      );
    });
  });
});

