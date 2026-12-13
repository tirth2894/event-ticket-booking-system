import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthPage } from '@/pages/AuthPage';

const mockLogin = vi.fn();
const mockRegister = vi.fn();

vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({
    user: null,
    token: null,
    isAuthenticated: false,
    isAdmin: false,
    login: mockLogin,
    register: mockRegister,
    logout: vi.fn(),
  }),
}));

describe('AuthPage registration', () => {
  it('captures basic profile details (phone, city, country) when creating an account', async () => {
    const user = userEvent.setup();
    mockRegister.mockResolvedValueOnce({
      id: 'usr-1',
      name: 'Priya Nair',
      email: 'priya@example.com',
      phone: '+91 98765 43210',
      city: 'Mumbai',
      country: 'India',
      role: 'user',
    });

    render(
      <MemoryRouter>
        <AuthPage />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('tab', { name: /register/i }));

    await user.type(screen.getByLabelText(/full name/i), 'Priya Nair');
    await user.type(screen.getByLabelText(/^email$/i), 'priya@example.com');
    await user.type(screen.getByLabelText(/phone number/i), '+91 98765 43210');
    await user.type(screen.getByLabelText(/^city$/i), 'Mumbai');

    await user.click(screen.getByRole('button', { name: /^country$/i }));
    await user.click(screen.getByRole('option', { name: 'India' }));

    await user.type(screen.getByLabelText(/^password$/i), 'Password123!');
    await user.type(screen.getByLabelText(/^confirm$/i), 'Password123!');

    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalledWith({
        name: 'Priya Nair',
        email: 'priya@example.com',
        phone: '+91 98765 43210',
        city: 'Mumbai',
        country: 'India',
        password: 'Password123!',
      });
    });
  });

  it('rejects an invalid phone number before submitting registration', async () => {
    const user = userEvent.setup();
    mockRegister.mockClear();

    render(
      <MemoryRouter>
        <AuthPage />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('tab', { name: /register/i }));

    await user.type(screen.getByLabelText(/full name/i), 'Priya Nair');
    await user.type(screen.getByLabelText(/^email$/i), 'priya@example.com');
    await user.type(screen.getByLabelText(/phone number/i), '123');
    await user.type(screen.getByLabelText(/^password$/i), 'Password123!');
    await user.type(screen.getByLabelText(/^confirm$/i), 'Password123!');

    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(
      await screen.findByText(/please enter a valid phone number/i),
    ).toBeInTheDocument();
    expect(mockRegister).not.toHaveBeenCalled();
  });
});
