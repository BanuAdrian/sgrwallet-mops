import { cleanup, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import api from '../services/api';
import ManagerStatsPage from './ManagerStatsPage';

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn()
  }
}));

describe('ManagerStatsPage', () => {
  afterEach(() => {
    cleanup();
  });

  it('shows only the connected store voucher and recycled counts', async () => {
    api.get.mockResolvedValue({
      data: {
        storeName: 'Lidl Centru',
        totalVouchers: 28,
        recycledVouchers: 19
      }
    });

    render(
      <MemoryRouter>
        <ManagerStatsPage />
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: 'Lidl Centru' })).toBeInTheDocument();
    expect(screen.getByText('28')).toBeInTheDocument();
    expect(screen.getByText('19')).toBeInTheDocument();
    expect(screen.getByText('Bonuri salvate')).toBeInTheDocument();
    expect(screen.getByText('Bonuri reciclate')).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith('/manager/statistics');
  });
});
