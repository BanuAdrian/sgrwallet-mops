package ro.mops.sgrwallet.service;

import ro.mops.sgrwallet.dto.MonthlyVoucherTotal;
import ro.mops.sgrwallet.model.Voucher;

import java.math.BigDecimal;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

public final class MonthlyVoucherTotalsCalculator {
    private static final int MONTH_COUNT = 12;

    public List<MonthlyVoucherTotal> calculate(List<Voucher> vouchers, YearMonth currentMonth) {
        YearMonth firstMonth = currentMonth.minusMonths(MONTH_COUNT - 1);
        Map<YearMonth, BigDecimal> totals = new TreeMap<>();
        for (int i = 0; i < MONTH_COUNT; i++) {
            totals.put(firstMonth.plusMonths(i), BigDecimal.ZERO);
        }

        for (Voucher voucher : vouchers) {
            YearMonth addedMonth = YearMonth.from(voucher.getAddedDate().atZone(ZoneOffset.UTC));
            if (totals.containsKey(addedMonth)) {
                totals.merge(addedMonth, voucher.getValue(), BigDecimal::add);
            }
        }

        return totals.entrySet().stream()
                .map(entry -> new MonthlyVoucherTotal(entry.getKey().toString(), entry.getValue()))
                .toList();
    }
}
