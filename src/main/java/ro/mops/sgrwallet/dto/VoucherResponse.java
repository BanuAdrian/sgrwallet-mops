package ro.mops.sgrwallet.dto;

import ro.mops.sgrwallet.model.VoucherSource;

import java.math.BigDecimal;
import java.time.Instant;

public record VoucherResponse(
        Long id,
        String voucherCode,
        String storeName,
        BigDecimal amount,
        Instant expiryDate,
        Instant addedDate,
        boolean used,
        boolean expired,
        VoucherSource source
) {
    public VoucherResponse(
            Long id,
            String voucherCode,
            String storeName,
            BigDecimal amount,
            Instant expiryDate,
            Instant addedDate,
            boolean used,
            VoucherSource source
    ) {
        this(id, voucherCode, storeName, amount, expiryDate, addedDate, used, false, source);
    }
}
