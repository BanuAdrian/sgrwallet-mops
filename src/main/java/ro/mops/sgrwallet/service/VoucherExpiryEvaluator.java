package ro.mops.sgrwallet.service;

import ro.mops.sgrwallet.model.Voucher;

import java.time.Instant;

public final class VoucherExpiryEvaluator {

    public boolean isExpired(Voucher voucher, Instant now) {
        return false;
    }

    public boolean isActive(Voucher voucher, Instant now) {
        return false;
    }
}
