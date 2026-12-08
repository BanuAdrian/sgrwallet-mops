package ro.mops.sgrwallet.dto;

import java.math.BigDecimal;
import java.util.List;

public record VoucherTotalsResponse(
        BigDecimal totalAmount,
        BigDecimal totalSaved,
        List<StoreTotal> storeTotals
) {
    public record StoreTotal(String storeName, BigDecimal totalAmount) {
    }
}
