import { cleanup, render, screen, within } from '@testing-library/react';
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
        recycledVouchers: 19,
        totalValue: 14,
        averageValue: 0.5,
        uniqueCustomers: 12,
        activeDays: 4,
        recentVouchers: [{
          addedDate: '2026-12-10T12:30:00Z',
          value: 0.5,
          recycled: false
        }],
        monthlyTrends: [
          { month: '2026-07', addedVouchers: 1, recycledVouchers: 0 },
          { month: '2026-08', addedVouchers: 2, recycledVouchers: 1 },
          { month: '2026-09', addedVouchers: 0, recycledVouchers: 1 },
          { month: '2026-10', addedVouchers: 4, recycledVouchers: 3 },
          { month: '2026-11', addedVouchers: 5, recycledVouchers: 2 },
          { month: '2026-12', addedVouchers: 3, recycledVouchers: 4 }
        ]
      }
    });

    render(
      <MemoryRouter>
        <ManagerStatsPage />
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: 'Lidl Centru' })).toBeInTheDocument();
    const statsGrid = screen.getByRole('region', { name: 'Statistici magazin' });
    expect(within(statsGrid).getByText('28')).toBeInTheDocument();
    expect(within(statsGrid).getByText('19')).toBeInTheDocument();
    expect(within(statsGrid).getByText('Bonuri salvate')).toBeInTheDocument();
    expect(within(statsGrid).getByText('Bonuri reciclate')).toBeInTheDocument();
    expect(within(statsGrid).getByText('14,00 RON')).toBeInTheDocument();
    expect(within(statsGrid).getByText('12')).toBeInTheDocument();
    expect(within(statsGrid).getByText('Zile active')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Rata de reciclare: 68%' })).toBeInTheDocument();
    const monthlyChart = screen.getByRole('img', { name: /Evoluția bonurilor în ultimele 6 luni/ });
    expect(monthlyChart.getAttribute('aria-label')).toContain(
      '2026-12: 3 bonuri salvate, 4 bonuri reciclate'
    );
    expect(screen.getByText('Nereciclate')).toBeInTheDocument();
    expect(screen.getByText('9')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Bonuri adăugate recent' })).toBeInTheDocument();
    expect(screen.getByText('Nereciclat')).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith('/manager/statistics');
  });

  it('shows a zero recycling rate when the store has no vouchers', async () => {
    api.get.mockResolvedValue({
      data: {
        storeName: 'Lidl Centru',
        totalVouchers: 0,
        recycledVouchers: 0,
        totalValue: 0,
        averageValue: 0,
        uniqueCustomers: 0,
        activeDays: 0,
        recentVouchers: [],
        monthlyTrends: []
      }
    });

    render(
      <MemoryRouter>
        <ManagerStatsPage />
      </MemoryRouter>
    );

    expect(await screen.findByRole('img', { name: 'Rata de reciclare: 0%' })).toBeInTheDocument();
    expect(screen.getByText('Nereciclate')).toBeInTheDocument();
  });
});
