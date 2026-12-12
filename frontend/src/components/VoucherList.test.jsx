import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import VoucherList from './VoucherList';

const vouchersFixture = [
  {
    id: 1,
    storeName: 'Lidl',
    voucherCode: 'SGR-LIDL-111',
    amount: 10.5,
    addedDate: '2026-06-10T10:00:00Z',
    expiryDate: '2099-08-01T23:59:59Z',
    used: false
  },
  {
    id: 2,
    storeName: 'Kaufland',
    voucherCode: 'SGR-KAUF-222',
    amount: 25.0,
    addedDate: '2026-06-14T10:00:00Z',
    expiryDate: '2099-07-01T23:59:59Z',
    used: false
  },
  {
    id: 3,
    storeName: 'Carrefour',
    voucherCode: 'SGR-CARR-333',
    amount: 5.0,
    addedDate: '2026-06-05T10:00:00Z',
    expiryDate: '2099-09-15T23:59:59Z',
    used: true
  },
  {
    id: 4,
    storeName: 'Lidl',
    voucherCode: 'SGR-LIDL-444',
    amount: 15.0,
    addedDate: '2026-05-01T10:00:00Z',
    expiryDate: '2020-01-01T23:59:59Z',
    used: false
  }
];

function renderVoucherList(vouchers = vouchersFixture) {
  return render(
    <VoucherList
      vouchers={vouchers}
      onMarkUsed={vi.fn().mockResolvedValue(true)}
      onScanClick={vi.fn()}
      onManualClick={vi.fn()}
      pendingVoucherId={null}
      totalAmount={35.5}
      totalSaved={55.5}
      storeTotals={[
        { storeName: 'Kaufland', totalAmount: 25.0 },
        { storeName: 'Lidl', totalAmount: 10.5 }
      ]}
    />
  );
}

describe('VoucherList filtering and sorting (US-07)', () => {
  afterEach(() => {
    cleanup();
  });

  it('filters vouchers by status pills without displaying a redundant result count', () => {
    renderVoucherList();

    expect(screen.queryByText(/Afișate \d+ din \d+ bonuri/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Disponibile' }));
    const availableItems = within(screen.getByRole('list', { name: 'Lista bonurilor' })).getAllByRole('listitem');
    expect(availableItems).toHaveLength(2);

    fireEvent.click(screen.getByRole('button', { name: 'Folosite' }));
    const usedItems = within(screen.getByRole('list', { name: 'Lista bonurilor' })).getAllByRole('listitem');
    expect(usedItems).toHaveLength(1);
    expect(usedItems[0]).toHaveTextContent('Carrefour');

    fireEvent.click(screen.getByRole('button', { name: 'Expirate' }));
    const expiredItems = within(screen.getByRole('list', { name: 'Lista bonurilor' })).getAllByRole('listitem');
    expect(expiredItems).toHaveLength(1);
    expect(expiredItems[0]).toHaveTextContent('Lidl');
    expect(expiredItems[0]).toHaveTextContent('Expirat');
  });

  it('filters vouchers by store and search text', () => {
    renderVoucherList();

    fireEvent.click(screen.getByRole('button', { name: 'Filtre / Sortare' }));
    fireEvent.change(screen.getByLabelText('Filtrează după magazin'), {
      target: { value: 'Lidl' }
    });
    expect(within(screen.getByRole('list', { name: 'Lista bonurilor' })).getAllByRole('listitem')).toHaveLength(2);

    fireEvent.change(screen.getByLabelText('Caută bon după magazin sau cod'), {
      target: { value: 'LIDL-111' }
    });
    const matched = within(screen.getByRole('list', { name: 'Lista bonurilor' })).getAllByRole('listitem');
    expect(matched).toHaveLength(1);
    expect(matched[0]).toHaveTextContent('10.50 RON');
  });

  it('sorts vouchers by amount descending and by earliest expiry date', () => {
    renderVoucherList();

    fireEvent.click(screen.getByRole('button', { name: 'Filtre / Sortare' }));
    fireEvent.change(screen.getByLabelText('Sortează bonurile'), {
      target: { value: 'AMOUNT_DESC' }
    });
    const byAmount = within(screen.getByRole('list', { name: 'Lista bonurilor' })).getAllByRole('listitem');
    expect(byAmount.map((item) => item.textContent)).toEqual([
      expect.stringContaining('25.00 RON'),
      expect.stringContaining('15.00 RON'),
      expect.stringContaining('10.50 RON'),
      expect.stringContaining('5.00 RON')
    ]);

    fireEvent.change(screen.getByLabelText('Sortează bonurile'), {
      target: { value: 'EXPIRY_ASC' }
    });
    const byExpiry = within(screen.getByRole('list', { name: 'Lista bonurilor' })).getAllByRole('listitem');
    expect(byExpiry[0]).toHaveTextContent('01.01.2020');
    expect(byExpiry[1]).toHaveTextContent('01.07.2099');
    expect(byExpiry[2]).toHaveTextContent('01.08.2099');
    expect(byExpiry[3]).toHaveTextContent('15.09.2099');
  });

  it('shows filtered empty state and resets filters cleanly', () => {
    renderVoucherList();

    fireEvent.click(screen.getByRole('button', { name: 'Filtre / Sortare' }));
    fireEvent.change(screen.getByLabelText('Caută bon după magazin sau cod'), {
      target: { value: 'NU-EXISTA-999' }
    });

    expect(screen.getByText('Niciun bon nu corespunde filtrelor selectate.')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Lista bonurilor' })).not.toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: 'Resetează filtrele' })[0]);

    expect(within(screen.getByRole('list', { name: 'Lista bonurilor' })).getAllByRole('listitem')).toHaveLength(4);
  });

  it('collapses advanced controls while keeping status filters visible', () => {
    renderVoucherList();

    expect(screen.getByRole('button', { name: 'Disponibile' })).toBeVisible();
    expect(screen.getByLabelText('Filtrează după magazin')).not.toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Filtre / Sortare' }));
    expect(screen.getByLabelText('Filtrează după magazin')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Filtre / Sortare' }));
    expect(screen.getByLabelText('Filtrează după magazin')).not.toBeVisible();
  });

  it('hides the filter toolbar when the user has no vouchers', () => {
    renderVoucherList([]);

    expect(screen.getByText('Nu ai bonuri salvate încă.')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Filtrare și sortare bonuri' })).not.toBeInTheDocument();
  });
});
