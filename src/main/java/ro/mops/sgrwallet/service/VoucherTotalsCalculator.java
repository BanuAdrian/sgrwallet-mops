package ro.mops.sgrwallet.service;

import ro.mops.sgrwallet.dto.VoucherTotalsResponse;
import ro.mops.sgrwallet.model.Voucher;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

public final class VoucherTotalsCalculator {

    public VoucherTotalsResponse calculate(List<Voucher> vouchers, Instant now) {
        Map<String, BigDecimal> totalsByStore = new TreeMap<>();
        BigDecimal totalSaved = BigDecimal.ZERO;

        for (Voucher voucher : vouchers) {
            totalSaved = totalSaved.add(voucher.getValue());
            if (!isActive(voucher, now)) {
                continue;
            }
            totalsByStore.merge(
                    voucher.getBusinessStore().getName(),
                    voucher.getValue(),
                    BigDecimal::add
            );
        }

        List<VoucherTotalsResponse.StoreTotal> storeTotals = totalsByStore.entrySet().stream()
                .map(entry -> new VoucherTotalsResponse.StoreTotal(entry.getKey(), entry.getValue()))
                .toList();
        BigDecimal totalAmount = storeTotals.stream()
                .map(VoucherTotalsResponse.StoreTotal::totalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return new VoucherTotalsResponse(totalAmount, totalSaved, storeTotals);
    }

    private static boolean isActive(Voucher voucher, Instant now) {
        return !voucher.isUsed() && voucher.getExpiryDate().isAfter(now);
    }
}
