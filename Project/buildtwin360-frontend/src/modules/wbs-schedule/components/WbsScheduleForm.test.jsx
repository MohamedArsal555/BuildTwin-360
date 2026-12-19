import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { WbsScheduleForm } from '../components/WbsScheduleForm';

describe('WBS & Schedule Module Form Validation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects empty required fields and invalid code, short title, and negative budget', async () => {
    const onSubmit = vi.fn();
    render(<WbsScheduleForm onSubmit={onSubmit} onCancel={vi.fn()} />);

    // Submit empty form
    fireEvent.click(screen.getByRole('button', { name: /Create Work Package/i }));

    expect(await screen.findByText('Work package code is required')).toBeInTheDocument();
    expect(screen.getByText('Work package title is required')).toBeInTheDocument();
    expect(screen.getByText('Planned start date is required')).toBeInTheDocument();
    expect(screen.getByText('Planned end date is required')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    // Invalid code pattern, short title (<3 chars), negative budget
    fireEvent.change(screen.getByLabelText(/Work Package Code/i), { target: { value: 'WP@BAD!' } });
    fireEvent.change(screen.getByLabelText(/Package Title/i), { target: { value: 'AB' } });
    fireEvent.change(screen.getByLabelText(/Budget Allocation/i), { target: { value: '-500' } });

    fireEvent.click(screen.getByRole('button', { name: /Create Work Package/i }));

    expect(
      await screen.findByText('Code can contain letters, numbers, hyphens, and dots')
    ).toBeInTheDocument();
    expect(screen.getByText('Title must be at least 3 characters')).toBeInTheDocument();
    expect(screen.getByText('Budget cannot be negative')).toBeInTheDocument();
  });

  it('calculates planned duration badge live and normalizes payload on valid submit', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<WbsScheduleForm onSubmit={onSubmit} onCancel={vi.fn()} />);

    fireEvent.change(screen.getByLabelText(/Work Package Code/i), { target: { value: ' wp-civ-09 ' } });
    fireEvent.change(screen.getByLabelText(/Package Title/i), { target: { value: '  Roof Waterproofing  ' } });
    fireEvent.change(screen.getByLabelText(/Budget Allocation/i), { target: { value: '450000' } });
    fireEvent.change(screen.getByLabelText(/Planned Start Date/i), { target: { value: '2026-11-01' } });
    fireEvent.change(screen.getByLabelText(/Planned End Date/i), { target: { value: '2026-11-10' } });

    expect(screen.getByText('Planned Duration: 10 days')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Create Work Package/i }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          code: 'WP-CIV-09',
          name: 'Roof Waterproofing',
          budgetAmount: 450000,
          plannedStartDate: '2026-11-01',
          plannedEndDate: '2026-11-10',
          actualStartDate: null,
          actualEndDate: null,
        })
      );
    });
  });
});

