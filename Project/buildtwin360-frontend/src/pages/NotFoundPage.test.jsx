import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { NotFoundPage } from './NotFoundPage';

describe('NotFoundPage Component', () => {
  const renderWithRouter = () => {
    return render(
      <BrowserRouter>
        <NotFoundPage />
      </BrowserRouter>
    );
  };

  it('renders 404 heading and construction intelligence context', () => {
    renderWithRouter();
    expect(screen.getByText('404')).toBeInTheDocument();
    expect(screen.getByText('Zone Not Found in Blueprint')).toBeInTheDocument();
    expect(screen.getByText(/BUILDTWIN \/\/ ERROR_LOG_404/i)).toBeInTheDocument();
  });

  it('toggles CAD Blueprint wireframe view mode interactively', () => {
    renderWithRouter();
    const toggleBtn = screen.getByRole('button', { name: /CAD Blueprint View/i });
    expect(toggleBtn).toBeInTheDocument();

    fireEvent.click(toggleBtn);
    expect(screen.getByText('Standard View')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Standard View/i }));
    expect(screen.getByText('CAD Blueprint View')).toBeInTheDocument();
  });

  it('renders primary recovery navigation buttons', () => {
    renderWithRouter();
    expect(screen.getByRole('button', { name: /Return to Dashboard/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Go Back/i })).toBeInTheDocument();
  });
});
