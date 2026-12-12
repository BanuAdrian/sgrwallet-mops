import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import api from '../services/api';
import AdminDashboardPage from './AdminDashboardPage';

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn()
  }
}));

const pendingManager = {
  id: 2,
  name: 'Maria Manager',
  email: 'maria@example.com',
  role: 'MANAGER',
  status: 'PENDING',
  storeName: 'Lidl'
};

const activeManager = {
  ...pendingManager,
  id: 3,
  email: 'active-manager@example.com',
  status: 'ACTIVE'
};
const users = [
  { id: 1, name: 'Admin', email: 'admin@example.com', role: 'ADMIN', status: 'ACTIVE' },
  pendingManager,
  activeManager,
  { id: 4, name: 'Utilizator', email: 'user@example.com', role: 'USER', status: 'ACTIVE' }
];

describe('AdminDashboardPage', () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem('sgr_email', 'admin@example.com');
    api.get.mockImplementation((url) => Promise.resolve({
      data: url === '/admin/audit-logs' ? [] : users
    }));
  });

  it('shows administration metrics and pending manager requests', async () => {
    render(
      <MemoryRouter>
        <AdminDashboardPage />
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: 'Bun venit, administrator' })).toBeInTheDocument();
    expect(screen.getByText('Total utilizatori').parentElement).toHaveTextContent('4');
    expect(screen.getByText('Manageri').parentElement).toHaveTextContent('2');
    expect(screen.getByText('Cereri în așteptare').parentElement).toHaveTextContent('1');
    const pendingCard = screen.getByRole('heading', { name: 'Cereri manageri' }).closest('.admin-dashboard-card');
    expect(within(pendingCard).getByText('maria@example.com')).toBeInTheDocument();
    expect(within(pendingCard).getByText('Lidl')).toBeInTheDocument();
  });

  it('approves a pending manager and updates the overview', async () => {
    api.patch.mockResolvedValue({ data: { ...pendingManager, status: 'ACTIVE' } });
    api.get.mockImplementation((url) => Promise.resolve({
      data: url === '/admin/audit-logs' ? [] : users
    }));

    render(
      <MemoryRouter>
        <AdminDashboardPage />
      </MemoryRouter>
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Aprobă' }));

    await waitFor(() => {
      expect(api.patch).toHaveBeenCalledWith('/admin/users/2/approve');
      expect(screen.getByText('Nu există cereri de manager în așteptare.')).toBeInTheDocument();
    });
  });

  it('opens the audit tab and displays audit entries', async () => {
    api.get.mockImplementation((url) => Promise.resolve({
      data: url === '/admin/audit-logs'
        ? [{
          id: 9,
          action: 'USER_BLOCKED',
          adminUserEmail: 'admin@example.com',
          targetUserEmail: 'user@example.com',
          timestamp: '2026-12-10T12:30:00Z',
          details: 'ACTIVE -> BLOCKED'
        }]
        : users
    }));

    render(
      <MemoryRouter>
        <AdminDashboardPage />
      </MemoryRouter>
    );

    fireEvent.click(await screen.findByRole('tab', { name: 'Loguri audit' }));

    const table = screen.getByRole('table', { name: 'Istoric acțiuni administrative' });
    expect(within(table).getByText('Utilizator blocat')).toBeInTheDocument();
    expect(within(table).getByText('ACTIVE -> BLOCKED')).toBeInTheDocument();
  });

  it('shows user management as a dashboard tab without repeating the audit history', async () => {
    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AdminDashboardPage />
      </MemoryRouter>
    );

    fireEvent.click(await screen.findByRole('tab', { name: 'Utilizatori' }));

    expect(screen.getByRole('tab', { name: 'Utilizatori' })).toHaveAttribute('aria-selected', 'true');
    const table = screen.getByRole('table', { name: 'Utilizatori platformă' });
    expect(within(table).getByText('maria@example.com')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Istoric acțiuni administrative' })).not.toBeInTheDocument();
    const ownAdminRow = within(table).getByText('admin@example.com').closest('tr');
    expect(within(ownAdminRow).getByText('Contul tău')).toBeInTheDocument();
    expect(within(ownAdminRow).queryByRole('button')).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Caută după nume, email sau rol'), {
      target: { value: 'active-manager' }
    });
    expect(within(table).getByText('active-manager@example.com')).toBeInTheDocument();
    expect(within(table).queryByText('maria@example.com')).not.toBeInTheDocument();
  });

  it('blocks users and confirms deletion from the users tab', async () => {
    api.patch.mockResolvedValue({ data: { ...activeManager, status: 'BLOCKED' } });
    api.delete.mockResolvedValue({});
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    render(
      <MemoryRouter initialEntries={['/admin/users']}>
        <AdminDashboardPage />
      </MemoryRouter>
    );

    const table = await screen.findByRole('table', { name: 'Utilizatori platformă' });
    const managerRow = within(table).getByText('active-manager@example.com').closest('tr');
    fireEvent.click(within(managerRow).getByRole('button', { name: 'Blochează' }));
    await waitFor(() => {
      expect(within(managerRow).getByText('BLOCKED')).toBeInTheDocument();
    });

    const userRow = within(table).getByText('user@example.com').closest('tr');
    fireEvent.click(within(userRow).getByRole('button', { name: 'Șterge' }));
    await waitFor(() => {
      expect(api.delete).toHaveBeenCalledWith('/admin/users/4');
      expect(within(table).queryByText('user@example.com')).not.toBeInTheDocument();
    });
    expect(window.confirm).toHaveBeenCalled();
  });
});
