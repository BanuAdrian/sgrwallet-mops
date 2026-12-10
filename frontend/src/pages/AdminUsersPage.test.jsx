import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import api from '../services/api';
import AdminUsersPage from './AdminUsersPage';

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn()
  }
}));

const user = {
  id: 12,
  name: 'Ana Pop',
  email: 'ana@example.com',
  role: 'MANAGER',
  status: 'ACTIVE'
};

describe('AdminUsersPage', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockResolvedValue({ data: [user] });
  });

  it('lists users and searches by name or email', async () => {
    render(
      <MemoryRouter>
        <AdminUsersPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('ana@example.com')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Caută după nume sau email'), {
      target: { value: 'ana' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Caută' }));

    await waitFor(() => {
      expect(api.get).toHaveBeenLastCalledWith('/admin/users', { params: { search: 'ana' } });
    });
  });

  it('toggles blocking and confirms before deletion', async () => {
    api.patch.mockResolvedValue({ data: { ...user, status: 'BLOCKED' } });
    api.delete.mockResolvedValue({});
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    render(
      <MemoryRouter>
        <AdminUsersPage />
      </MemoryRouter>
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Blochează' }));
    expect(await screen.findByText('BLOCKED')).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Șterge' })[0]);

    await waitFor(() => {
      expect(api.delete).toHaveBeenCalledWith('/admin/users/12');
    });
    expect(window.confirm).toHaveBeenCalled();
  });

  it('approves a pending manager and makes the account active', async () => {
    const pendingManager = { ...user, status: 'PENDING' };
    api.get.mockResolvedValue({ data: [pendingManager] });
    api.patch.mockResolvedValue({ data: { ...pendingManager, status: 'ACTIVE' } });

    render(
      <MemoryRouter>
        <AdminUsersPage />
      </MemoryRouter>
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Aprobă' }));

    expect(api.patch).toHaveBeenCalledWith('/admin/users/12/approve');
    expect(await screen.findByText('ACTIVE')).toBeInTheDocument();
  });
});
