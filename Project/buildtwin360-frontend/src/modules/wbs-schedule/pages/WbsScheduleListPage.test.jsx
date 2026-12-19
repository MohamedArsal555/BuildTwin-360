import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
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
import { WbsScheduleListPage } from './WbsScheduleListPage';

function renderWithQuery(ui) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

describe('WbsScheduleListPage Section Visibility', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders core scheduling tabs and excludes the Delay Risk & Forecast Finish (DRS / FCD) section', async () => {
    apiClient.get.mockResolvedValue({ data: { data: [] } });

    renderWithQuery(<WbsScheduleListPage />);

    expect(await screen.findByText(/Work Packages & Timeline/i)).toBeInTheDocument();
    expect(screen.getByText(/WBS Activities & Quantities/i)).toBeInTheDocument();
    expect(screen.getByText(/CPM Network & Precedence/i)).toBeInTheDocument();
    expect(screen.getByText(/Schedule Control/i)).toBeInTheDocument();

    expect(
      screen.queryByText(/Delay Risk & Forecast Finish/i)
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/WBS Blocker Impact, Delay Risk Score/i)
    ).not.toBeInTheDocument();
  });
});

