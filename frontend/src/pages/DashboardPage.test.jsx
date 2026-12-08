import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import api from '../services/api';
import DashboardPage from './DashboardPage';

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn(),
    patch: vi.fn(),
    post: vi.fn()
  }
}));

const activeVoucher = {
  id: 1,
  storeName: 'Lidl',
  voucherCode: '201001502000000294104352',
  amount: 10.5,
  used: false
};

const usedVoucher = { ...activeVoucher, used: true };
let totalsResponse;

function renderDashboard() {
  return render(
    <MemoryRouter>
      <DashboardPage />
    </MemoryRouter>
  );
}

describe('DashboardPage voucher usage', () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    totalsResponse = {
      data: {
        totalAmount: 10.5,
        storeTotals: [{ storeName: 'Lidl', totalAmount: 10.5 }]
      }
    };
    api.get.mockImplementation((path) => {
      if (path === '/vouchers/totals') {
        return Promise.resolve(totalsResponse);
      }
      if (path === '/leaderboard/monthly') {
        return Promise.resolve({ data: [] });
      }
      return Promise.resolve({ data: [activeVoucher] });
    });
    api.patch.mockResolvedValue({ data: usedVoucher });
  });

  it('displays the voucher barcode and available balance', async () => {
    renderDashboard();

    const barcode = await screen.findByRole('img', {
      name: `Cod de bare pentru bonul ${activeVoucher.voucherCode}`
    });
    expect(barcode.querySelectorAll('svg rect').length).toBeGreaterThan(0);
    expect(screen.getByText(activeVoucher.voucherCode)).toBeInTheDocument();
    expect(screen.getByText('Sold disponibil: 10.50 RON')).toBeInTheDocument();
    expect(screen.getByText('Lidl: 10.50 RON')).toBeInTheDocument();
  });

  it('loads and displays the monthly leaderboard', async () => {
    api.get.mockImplementation((path) => {
      if (path === '/vouchers/totals') {
        return Promise.resolve(totalsResponse);
      }
      if (path === '/leaderboard/monthly') {
        return Promise.resolve({
          data: [{
            rank: 1,
            displayName: 'a***@example.com',
            totalAmount: 12.5
          }]
        });
      }
      return Promise.resolve({ data: [activeVoucher] });
    });

    renderDashboard();

    expect(await screen.findByRole('heading', { name: 'Clasament lunar' }))
      .toBeInTheDocument();
    const leaderboard = await screen.findByRole('list', { name: 'Clasament utilizatori' });
    const rankedEntry = within(leaderboard).getByRole('listitem');
    expect(rankedEntry).toHaveTextContent('a***@example.com');
    expect(rankedEntry).toHaveTextContent('12.50 RON');
    expect(api.get).toHaveBeenCalledWith('/leaderboard/monthly');
  });

  it('marks a voucher used and deducts its value from the available balance', async () => {
    renderDashboard();
    await screen.findByText('Lidl: 10.50 RON');
    totalsResponse = { data: { totalAmount: 0, storeTotals: [] } };
    const usedCheckbox = await screen.findByRole('checkbox', {
      name: `Marchează bonul ${activeVoucher.voucherCode} ca folosit`
    });

    fireEvent.click(usedCheckbox);

    await waitFor(() => {
      expect(api.patch).toHaveBeenCalledWith('/vouchers/1/used');
      expect(screen.getByText('Sold disponibil: 0.00 RON')).toBeInTheDocument();
    });
    expect(api.get).toHaveBeenCalledWith('/vouchers/totals');
    expect(screen.getByRole('checkbox', {
      name: `Marchează bonul ${activeVoucher.voucherCode} ca folosit`
    })).toBeChecked();
  });

  it('refreshes total and per-store amounts after adding a voucher', async () => {
    api.post.mockResolvedValue({
      data: {
        id: 2,
        storeName: 'Kaufland',
        voucherCode: 'SGR-222',
        amount: 4,
        used: false
      }
    });
    renderDashboard();
    await screen.findByText('Lidl: 10.50 RON');
    totalsResponse = {
      data: {
        totalAmount: 14.5,
        storeTotals: [
          { storeName: 'Kaufland', totalAmount: 4 },
          { storeName: 'Lidl', totalAmount: 10.5 }
        ]
      }
    };

    fireEvent.change(document.querySelector('input[name="storeName"]'), {
      target: { value: 'Kaufland' }
    });
    fireEvent.change(document.querySelector('input[name="amount"]'), {
      target: { value: '4' }
    });
    fireEvent.change(document.querySelector('input[name="issuedAt"]'), {
      target: { value: '2026-03-15' }
    });
    fireEvent.change(document.querySelector('input[name="expiresAt"]'), {
      target: { value: '2027-03-15' }
    });
    fireEvent.change(document.querySelector('input[name="voucherCode"]'), {
      target: { value: 'SGR-222' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Adaugă voucher' }));

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith('/vouchers/totals');
      expect(screen.getByText('Sold disponibil: 14.50 RON')).toBeInTheDocument();
      expect(screen.getByText('Kaufland: 4.00 RON')).toBeInTheDocument();
    });
  });

  it('fills editable confirmation fields from OCR and confirms the corrected voucher', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        barcode_number: '98000020015000551623',
        store_name: 'Carrefour',
        voucher_value: 1.5,
        print_date: '2025-05-10',
        raw_text: 'receipt text'
      })
    });
    api.post.mockResolvedValue({
      data: {
        id: 2,
        storeName: 'Carrefour',
        voucherCode: '98000020015000551623',
        amount: 2,
        used: false
      }
    });

    renderDashboard();
    const file = new File(['receipt'], 'receipt.jpg', { type: 'image/jpeg' });
    fireEvent.change(document.querySelector('input[type="file"]'), { target: { files: [file] } });
    fireEvent.click(screen.getByRole('button', { name: 'Scan with OCR' }));

    await waitFor(() => {
      expect(screen.getByDisplayValue('Carrefour')).toBeInTheDocument();
      expect(screen.getByDisplayValue('2026-05-10')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByDisplayValue('1.5'), { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmă voucherul' }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/vouchers', expect.objectContaining({
        storeName: 'Carrefour',
        voucherCode: '98000020015000551623',
        amount: '2',
        expiresAt: '2026-05-10',
        source: 'OCR'
      }));
    });
  });

  it('calculates expiry one year after a manually entered issue date', () => {
    renderDashboard();

    fireEvent.change(document.querySelector('input[name="issuedAt"]'), {
      target: { value: '2026-03-15' }
    });

    expect(screen.getByDisplayValue('2027-03-15')).toBeInTheDocument();
  });
});
