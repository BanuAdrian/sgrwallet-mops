package ro.mops.sgrwallet.service;

import ro.mops.sgrwallet.model.Voucher;

import java.time.Instant;

public final class VoucherExpiryEvaluator {

    public boolean isExpired(Voucher voucher, Instant now) {
        if (voucher == null) {
            return false;
        }
        return voucher.isExpired()
                || (voucher.getExpiryDate() != null && !voucher.getExpiryDate().isAfter(now));
    }

    public boolean isActive(Voucher voucher, Instant now) {
        return voucher != null && !voucher.isUsed() && !isExpired(voucher, now);
    }
}
