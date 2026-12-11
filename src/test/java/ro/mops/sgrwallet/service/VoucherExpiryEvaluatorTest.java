package ro.mops.sgrwallet.service;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import ro.mops.sgrwallet.model.Voucher;

import java.time.Instant;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class VoucherExpiryEvaluatorTest {

    private final VoucherExpiryEvaluator evaluator = new VoucherExpiryEvaluator();
    private final Instant now = Instant.parse("2026-03-15T10:00:00Z");

    @Test
    @DisplayName("US-09: Marcheaza bonul ca expirat cand data expirarii este in trecut")
    void shouldDetectVoucherAsExpiredWhenExpiryDateIsInThePast() {
        Voucher voucher = createVoucher(Instant.parse("2026-03-15T09:59:59Z"), false, false);

        assertTrue(evaluator.isExpired(voucher, now));
        assertFalse(evaluator.isActive(voucher, now));
    }

    @Test
    @DisplayName("US-09: Marcheaza bonul ca expirat exact la momentul expirarii")
    void shouldDetectVoucherAsExpiredAtExactExpiryInstant() {
        Voucher voucher = createVoucher(now, false, false);

        assertTrue(evaluator.isExpired(voucher, now));
        assertFalse(evaluator.isActive(voucher, now));
    }

    @Test
    @DisplayName("US-09: Pastreaza bonul activ cand data expirarii este in viitor")
    void shouldKeepVoucherActiveWhenExpiryDateIsInTheFuture() {
        Voucher voucher = createVoucher(Instant.parse("2026-03-15T10:00:01Z"), false, false);

        assertFalse(evaluator.isExpired(voucher, now));
        assertTrue(evaluator.isActive(voucher, now));
    }

    @Test
    @DisplayName("US-09: Respecta flag-ul expired persistat chiar daca data expirarii nu este depasita")
    void shouldTreatPersistedExpiredVoucherAsExpired() {
        Voucher voucher = createVoucher(Instant.parse("2026-12-31T23:59:59Z"), false, true);

        assertTrue(evaluator.isExpired(voucher, now));
        assertFalse(evaluator.isActive(voucher, now));
    }

    @Test
    @DisplayName("US-09: Un bon deja folosit nu este activ chiar daca nu a expirat")
    void shouldTreatUsedVoucherAsInactive() {
        Voucher voucher = createVoucher(Instant.parse("2026-12-31T23:59:59Z"), true, false);

        assertFalse(evaluator.isExpired(voucher, now));
        assertFalse(evaluator.isActive(voucher, now));
    }

    private Voucher createVoucher(Instant expiryDate, boolean used, boolean expired) {
        Voucher voucher = new Voucher();
        voucher.setExpiryDate(expiryDate);
        voucher.setUsed(used);
        voucher.setExpired(expired);
        return voucher;
    }
}
