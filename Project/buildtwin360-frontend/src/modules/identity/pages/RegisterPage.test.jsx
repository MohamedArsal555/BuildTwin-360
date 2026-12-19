import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { useAuthStore } from '@/context/authStore';
import { RegisterPage } from './RegisterPage';

describe('Identity Module Validation (RegisterPage)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('rejects empty registration submission with required field errors', async () => {
    render(
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /Create Account/i }));

    expect(await screen.findByText('Username is required')).toBeInTheDocument();
    expect(screen.getByText('Email address is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(screen.getByText('Please confirm your password')).toBeInTheDocument();
  });

  it('rejects invalid username format, malformed email, short password, and mismatched confirm password', async () => {
    render(
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByPlaceholderText('e.g. rajesh_kumar'), {
      target: { value: 'ab' },
    });
    fireEvent.change(screen.getByPlaceholderText('e.g. rajesh@ashokbuilders.com'), {
      target: { value: 'invalid-email' },
    });
    fireEvent.change(screen.getByPlaceholderText('At least 6 characters'), {
      target: { value: '123' },
    });
    fireEvent.change(screen.getByPlaceholderText('Confirm your password'), {
      target: { value: 'different' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Create Account/i }));

    expect(await screen.findByText('Must be at least 3 characters')).toBeInTheDocument();
    expect(screen.getByText('Invalid email address format')).toBeInTheDocument();
    expect(screen.getByText('Password must be at least 6 characters')).toBeInTheDocument();
    expect(screen.getByText('Passwords do not match')).toBeInTheDocument();
  });

  it('submits valid normalized payload and displays PENDING_APPROVAL confirmation', async () => {
    const mockRegister = vi.fn().mockResolvedValue({ status: 'PENDING_APPROVAL' });
    useAuthStore.setState({ register: mockRegister });

    render(
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByPlaceholderText('e.g. rajesh_kumar'), {
      target: { value: '  rajesh_pm  ' },
    });
    fireEvent.change(screen.getByPlaceholderText('e.g. rajesh@ashokbuilders.com'), {
      target: { value: '  Rajesh@AshokBuilders.COM  ' },
    });
    fireEvent.change(screen.getByPlaceholderText('At least 6 characters'), {
      target: { value: 'Secure@123' },
    });
    fireEvent.change(screen.getByPlaceholderText('Confirm your password'), {
      target: { value: 'Secure@123' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Create Account/i }));

    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalledWith({
        username: 'rajesh_pm',
        email: 'rajesh@ashokbuilders.com',
        password: 'Secure@123',
        roles: ['SITE_ENGINEER'],
      });
    });

    expect(await screen.findByText('Registration Submitted!')).toBeInTheDocument();
    expect(screen.getByText('Status: PENDING_APPROVAL')).toBeInTheDocument();
  });
});

