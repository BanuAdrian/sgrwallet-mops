import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import api from './services/api';
import App from './App';

vi.mock('./services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn()
  }
}));

describe('admin routing', () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    api.get.mockResolvedValue({ data: [] });
  });

  it('sends an administrator to the admin portal after login', async () => {
    api.post.mockResolvedValue({
      data: {
        token: 'admin-token',
        role: 'Admin',
        email: 'admin@example.com'
      }
    });

    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText('E-mail'), {
      target: { value: 'admin@example.com' }
    });
    fireEvent.change(screen.getByLabelText('Parolă'), {
      target: { value: 'password' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Autentificare' }));

    expect(await screen.findByRole('heading', { name: 'Bun venit, administrator' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Bonurile tale' })).not.toBeInTheDocument();
  });

  it('redirects administrators away from the user dashboard route', async () => {
    localStorage.setItem('sgr_token', 'admin-token');
    localStorage.setItem('sgr_role', 'ADMIN');

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: 'Bun venit, administrator' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Bonurile tale' })).not.toBeInTheDocument();
  });

  it('opens the unified admin portal on the users tab at /admin/users', async () => {
    localStorage.setItem('sgr_token', 'admin-token');
    localStorage.setItem('sgr_role', 'ADMIN');
    api.get.mockImplementation((url) => Promise.resolve({
      data: url === '/admin/audit-logs' ? [] : [{
        id: 1,
        name: 'Maria',
        email: 'maria@example.com',
        role: 'USER',
        status: 'ACTIVE'
      }]
    }));

    render(
      <MemoryRouter initialEntries={['/admin/users']}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByRole('table', { name: 'Utilizatori platformă' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Utilizatori' })).toHaveAttribute('aria-selected', 'true');
  });

  it('redirects managers from the user dashboard to their store dashboard', async () => {
    localStorage.setItem('sgr_token', 'manager-token');
    localStorage.setItem('sgr_role', 'MANAGER');
    api.get.mockResolvedValue({
      data: {
        storeName: 'Lidl',
        totalVouchers: 0,
        recycledVouchers: 0,
        totalValue: 0,
        averageValue: 0,
        uniqueCustomers: 0,
        activeDays: 0,
        monthlyTrends: [],
        recentVouchers: []
      }
    });

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: 'Lidl' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Bonurile tale' })).not.toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith('/manager/statistics');
  });
});
