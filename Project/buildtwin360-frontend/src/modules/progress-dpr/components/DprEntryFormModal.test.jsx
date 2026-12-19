import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { DprEntryFormModal } from './DprEntryFormModal';

describe('Progress DPR Modal Validation & Active Project Binding', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('binds created DPR strictly to the selected active projectId and projectName', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const projects = [
      { id: 1, code: 'PADUR-AG-01', name: 'Ashok Grandeur' },
      { id: 2, code: 'PRJ-003', name: 'Shollinganallur House Renovation' },
    ];

    render(
      <DprEntryFormModal
        open={true}
        onClose={vi.fn()}
        onSave={onSave}
        isSaving={false}
        submittedBy="Site Engineer"
        projectId={2}
        activeProject={projects[1]}
        projects={projects}
      />
    );

    expect(screen.getByText('Saving exclusively to this project')).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('e.g. Slab concreting at Level 03'), {
      target: { value: 'Bathroom waterproofing' },
    });

    fireEvent.click(screen.getByRole('button', { name: /^Submit DPR$/i }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(
        expect.objectContaining({
          projectId: 2,
          projectName: 'Shollinganallur House Renovation',
          activity: 'Bathroom waterproofing',
          status: 'SUBMITTED',
        }),
        false
      );
    });
  });

  it('rejects partial completed quantity row with non-positive quantity or missing item name when submitting', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);

    render(
      <DprEntryFormModal
        open={true}
        onClose={vi.fn()}
        onSave={onSave}
        isSaving={false}
        submittedBy="Site Engineer"
        projectId={1}
        activeProject={{ id: 1, code: 'PADUR-AG-01', name: 'Ashok Grandeur' }}
        projects={[{ id: 1, code: 'PADUR-AG-01', name: 'Ashok Grandeur' }]}
      />
    );

    // Provide a work item description but leave quantity <= 0
    fireEvent.change(screen.getByPlaceholderText('e.g. Concrete placement'), {
      target: { value: 'Column pour' },
    });
    fireEvent.change(screen.getByPlaceholderText('0.00'), {
      target: { value: '0' },
    });

    fireEvent.click(screen.getByRole('button', { name: /^Submit DPR$/i }));

    expect(await screen.findByText('Enter a quantity greater than zero.')).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();

    // Fix quantity and verify submission succeeds
    fireEvent.change(screen.getByPlaceholderText('0.00'), {
      target: { value: '14.5' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^Submit DPR$/i }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledTimes(1);
    });
  });
});

