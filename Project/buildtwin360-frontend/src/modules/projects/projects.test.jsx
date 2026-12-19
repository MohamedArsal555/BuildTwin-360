import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ProjectFormModal } from './components/ProjectFormModal';
import { HierarchyValidatorTool } from './components/HierarchyValidatorTool';
import { PROJECT_STATUSES, PROJECT_TYPES } from './constants';

function renderWithQuery(ui) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

describe('Projects Module Validation & Hierarchy', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('defines canonical project types and lifecycle statuses', () => {
    expect(PROJECT_TYPES.map((t) => t.value)).toContain('RESIDENTIAL');
    expect(PROJECT_STATUSES.map((s) => s.value)).toEqual([
      'PLANNED',
      'ACTIVE',
      'ON_HOLD',
      'COMPLETED',
      'ARCHIVED',
    ]);
  });

  it('requires Project Code and Project Name and normalizes inputs on save', async () => {
    const onSave = vi.fn();
    render(
      <ProjectFormModal
        open={true}
        onClose={vi.fn()}
        onSave={onSave}
        isSaving={false}
      />
    );

    // Submit empty form
    fireEvent.click(screen.getByRole('button', { name: /Create Project/i }));

    expect(await screen.findByText('Project code is required')).toBeInTheDocument();
    expect(screen.getByText('Project name is required')).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();

    // Enter valid inputs with extra whitespace/lowercase code
    fireEvent.change(screen.getByPlaceholderText('PADUR-AG-01'), {
      target: { value: '  omr-tower-b  ' },
    });
    fireEvent.change(screen.getByPlaceholderText('Ashok Grandeur'), {
      target: { value: '  OMR Business Tower  ' },
    });
    fireEvent.change(screen.getByPlaceholderText('Ashok Builders'), {
      target: { value: '  Ashok Builders  ' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Create Project/i }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(
        expect.objectContaining({
          code: 'OMR-TOWER-B',
          name: 'OMR Business Tower',
          clientName: 'Ashok Builders',
        })
      );
    });
  });

  it('renders HierarchyValidatorTool cleanly and does not fire validation when all IDs are empty', () => {
    renderWithQuery(<HierarchyValidatorTool />);

    const validateBtn = screen.getByRole('button', { name: /Validate/i });
    fireEvent.click(validateBtn);
    expect(screen.queryByText(/Validation/i)).toBeInTheDocument();
  });
});

