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

vi.mock('react-chartjs-2', () => ({
  Bar: () => <canvas />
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
        totalSaved: 10.5,
        storeTotals: [{ storeName: 'Lidl', totalAmount: 10.5 }]
      }
    };
    api.get.mockImplementation((path) => {
      if (path === '/vouchers/totals') {
        return Promise.resolve(totalsResponse);
      }
      if (path === '/vouchers/monthly-totals') {
        return Promise.resolve({ data: [] });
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

    const barcodeLabel = `Cod de bare pentru bonul ${activeVoucher.voucherCode}`;
    expect(screen.queryByRole('img', { name: barcodeLabel })).not.toBeInTheDocument();
    fireEvent.click(await screen.findByRole('button', {
      name: 'Afișează bonul de la Lidl, 10.50 RON'
    }));

    const barcode = await screen.findByRole('img', {
      name: barcodeLabel
    });
    expect(barcode.querySelectorAll('svg rect').length).toBeGreaterThan(0);
    expect(screen.getByText(activeVoucher.voucherCode)).toBeInTheDocument();
    expect(screen.getByText('Sold disponibil')).toBeInTheDocument();
    expect(document.querySelector('.wallet-balance strong')).toHaveTextContent('10.50 RON');
    expect(document.querySelector('.wallet-available-count')).toHaveTextContent('1 bon disponibil');
    expect(screen.getByText('Lidl: 10.50 RON')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Închide codul de bare' }));
    expect(screen.queryByRole('img', { name: barcodeLabel })).not.toBeInTheDocument();
  });

  it('displays lifetime savings separately from the available balance', async () => {
    totalsResponse.data.totalSaved = 67.5;

    renderDashboard();

    expect(await screen.findByText('Total economisit')).toBeInTheDocument();
    expect(document.querySelector('.wallet-total-saved strong')).toHaveTextContent('67.50 RON');
    expect(screen.getByText('Sold disponibil')).toBeInTheDocument();
    expect(document.querySelector('.wallet-balance strong')).toHaveTextContent('10.50 RON');
  });

  it('supports keyboard navigation between the dashboard tabs', () => {
    renderDashboard();

    const vouchersTab = screen.getByRole('tab', { name: 'Bonuri' });
    const statisticsTab = screen.getByRole('tab', { name: 'Statistici & Clasament' });
    fireEvent.keyDown(vouchersTab, { key: 'ArrowRight' });

    expect(statisticsTab).toHaveAttribute('aria-selected', 'true');
    expect(statisticsTab).toHaveFocus();
  });

  it('loads and displays monthly totals and the leaderboard', async () => {
    api.get.mockImplementation((path) => {
      if (path === '/vouchers/totals') {
        return Promise.resolve(totalsResponse);
      }
      if (path === '/vouchers/monthly-totals') {
        return Promise.resolve({
          data: [{ month: '2026-01', totalAmount: 10.5 }]
        });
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

    fireEvent.click(screen.getByRole('tab', { name: 'Statistici & Clasament' }));
    expect(screen.getByRole('tabpanel', { name: 'Statistici & Clasament' })).toBeVisible();
    expect(document.getElementById('wallet-panel-vouchers')).toHaveAttribute('hidden');
    expect(await screen.findByRole('heading', { name: 'Bonuri adăugate pe luni' }))
      .toBeInTheDocument();
    expect(await screen.findByRole('img', {
      name: 'Valoarea bonurilor adăugate pe luni: 2026-01: 10.50 RON'
    })).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith('/vouchers/monthly-totals');
    expect(await screen.findByRole('heading', { name: 'Clasament lunar' }))
      .toBeInTheDocument();
    const leaderboard = await screen.findByRole('list', { name: 'Clasament utilizatori' });
    const rankedEntry = within(leaderboard).getByRole('listitem');
    expect(within(rankedEntry).getByLabelText('Locul 1')).toHaveTextContent('1');
    expect(rankedEntry).toHaveTextContent('a***@example.com');
    expect(rankedEntry).toHaveTextContent('12.50 RON');
    expect(api.get).toHaveBeenCalledWith('/leaderboard/monthly');
  });

  it('marks a voucher used and deducts its value from the available balance', async () => {
    renderDashboard();
    await screen.findByText('Lidl: 10.50 RON');
    totalsResponse = { data: { totalAmount: 0, totalSaved: 10.5, storeTotals: [] } };
    fireEvent.click(await screen.findByRole('button', {
      name: 'Afișează bonul de la Lidl, 10.50 RON'
    }));
    fireEvent.click(screen.getByRole('button', { name: 'Am folosit acest bon' }));

    await waitFor(() => {
      expect(api.patch).toHaveBeenCalledWith('/vouchers/1/used');
      expect(document.querySelector('.wallet-balance strong')).toHaveTextContent('0.00 RON');
      expect(screen.getByText('Total economisit')).toBeInTheDocument();
      expect(document.querySelector('.wallet-total-saved strong')).toHaveTextContent('10.50 RON');
    });
    expect(api.get).toHaveBeenCalledWith('/vouchers/totals');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', {
      name: 'Afișează bonul de la Lidl, 10.50 RON'
    })).toBeDisabled();
  });

  it('does not open an expired voucher for scanning', async () => {
    api.get.mockImplementation((path) => path === '/vouchers/totals'
      ? Promise.resolve(totalsResponse)
      : path === '/vouchers/monthly-totals' || path === '/leaderboard/monthly'
        ? Promise.resolve({ data: [] })
        : Promise.resolve({
          data: [{ ...activeVoucher, expiryDate: '2020-01-01T00:00:00Z' }]
        }));
    renderDashboard();

    expect(await screen.findByText('Expirat')).toBeInTheDocument();
    expect(document.querySelector('.wallet-available-count')).toHaveTextContent('0 bonuri disponibile');
    expect(screen.getByRole('button', {
      name: 'Afișează bonul de la Lidl, 10.50 RON'
    })).toBeDisabled();
  });

  it('treats a voucher marked expired by the backend as expired and disabled', async () => {
    api.get.mockImplementation((path) => path === '/vouchers/totals'
      ? Promise.resolve(totalsResponse)
      : path === '/vouchers/monthly-totals' || path === '/leaderboard/monthly'
        ? Promise.resolve({ data: [] })
        : Promise.resolve({
          data: [{ ...activeVoucher, expired: true, expiryDate: '2099-01-01T00:00:00Z' }]
        }));
    renderDashboard();

    expect(await screen.findByText('Expirat')).toBeInTheDocument();
    expect(document.querySelector('.wallet-available-count')).toHaveTextContent('0 bonuri disponibile');
    expect(screen.getByRole('button', {
      name: 'Afișează bonul de la Lidl, 10.50 RON'
    })).toBeDisabled();
  });

  it('opens the manual add modal from the summary card', async () => {
    renderDashboard();

    fireEvent.click(screen.getByRole('button', { name: 'Adaugă manual' }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Adaugă manual' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Închide formularul' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens the file picker directly from the scan action', () => {
    renderDashboard();
    const fileInput = document.querySelector('input[type="file"]');
    const clickFileInput = vi.spyOn(fileInput, 'click');

    fireEvent.click(screen.getByRole('button', { name: 'Scanează bon' }));

    expect(clickFileInput).toHaveBeenCalledOnce();
  });

  it('shows OCR errors inside the add modal', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: false });
    renderDashboard();
    const file = new File(['receipt'], 'receipt.jpg', { type: 'image/jpeg' });
    fireEvent.change(document.querySelector('input[type="file"]'), { target: { files: [file] } });

    const error = await screen.findByRole('alert');
    expect(error).toHaveTextContent('Scanarea nu a reușit.');
    expect(error.closest('.wallet-add-modal')).not.toBeNull();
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
    fireEvent.click(screen.getByRole('button', { name: 'Adaugă manual' }));
    await screen.findByRole('heading', { name: 'Adaugă manual' });
    totalsResponse = {
      data: {
        totalAmount: 14.5,
        totalSaved: 14.5,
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
    fireEvent.click(screen.getByRole('button', { name: 'Salvează bonul' }));

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith('/vouchers/totals');
      expect(document.querySelector('.wallet-balance strong')).toHaveTextContent('14.50 RON');
      expect(screen.getByText('Kaufland: 4.00 RON')).toBeInTheDocument();
    });
    expect(api.get.mock.calls.filter(([path]) => path === '/vouchers/monthly-totals')).toHaveLength(2);
    expect(api.get.mock.calls.filter(([path]) => path === '/leaderboard/monthly')).toHaveLength(2);
  });

  it('automatically scans a selected image and lets the user correct OCR values', async () => {
    let finishScan;
    globalThis.fetch = vi.fn().mockImplementation(() => new Promise((resolve) => {
      finishScan = resolve;
    }));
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

    expect(await screen.findByRole('status')).toHaveTextContent('Se extrag datele din fotografie');
    expect(screen.queryByRole('textbox', { name: /Magazin/ })).not.toBeInTheDocument();
    finishScan({
      ok: true,
      json: async () => ({
        barcode_number: '98000020015000551623',
        store_name: 'Carrefour',
        voucher_value: 1.5,
        print_date: '2025-05-10',
        raw_text: 'receipt text'
      })
    });

    await waitFor(() => {
      expect(screen.getByDisplayValue('Carrefour')).toBeInTheDocument();
      expect(screen.getByDisplayValue('2026-05-10')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByDisplayValue('1.5'), { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmă și salvează bonul' }));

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
    fireEvent.click(screen.getByRole('button', { name: 'Adaugă manual' }));

    fireEvent.change(document.querySelector('input[name="issuedAt"]'), {
      target: { value: '2026-03-15' }
    });

    expect(screen.getByDisplayValue('2027-03-15')).toBeInTheDocument();
  });
});
