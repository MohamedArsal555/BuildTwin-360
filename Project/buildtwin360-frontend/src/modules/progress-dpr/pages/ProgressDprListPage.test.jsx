import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

vi.mock('@/lib/apiClient', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

import { apiClient } from '@/lib/apiClient';
import { ProgressDprListPage } from './ProgressDprListPage';

function renderWithProviders(ui) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <MemoryRouter>
      <QueryClientProvider client={qc}>{ui}</QueryClientProvider>
    </MemoryRouter>
  );
}

describe('ProgressDprListPage Section Visibility', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders core DPR tabs and excludes the Site Execution Blockers & Delays section', async () => {
    apiClient.get.mockImplementation((url) => {
      if (String(url).includes('/progress-history')) {
        return Promise.resolve({
          data: {
            data: {
              totalEntries: 3,
              totalBlockersEncountered: 2,
              items: { content: [] },
            },
          },
        });
      }
      return Promise.resolve({ data: { data: [] } });
    });

    renderWithProviders(<ProgressDprListPage />);

    expect(
      await screen.findByText(/Daily Progress & Production Module/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/Daily Progress Reports \(DPR\)/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Progress History & Production Journal/i)
    ).toBeInTheDocument();

    expect(
      screen.queryByText(/Site Execution Blockers & Delays/i)
    ).not.toBeInTheDocument();
  });
});

