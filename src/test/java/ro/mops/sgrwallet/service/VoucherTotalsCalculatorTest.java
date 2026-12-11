package ro.mops.sgrwallet.service;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import ro.mops.sgrwallet.dto.VoucherTotalsResponse;
import ro.mops.sgrwallet.model.BusinessStore;
import ro.mops.sgrwallet.model.Voucher;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

class VoucherTotalsCalculatorTest {

    private final VoucherTotalsCalculator calculator = new VoucherTotalsCalculator();
    private final Instant now = Instant.parse("2026-12-07T10:00:00Z");

    @Test
    @DisplayName("US-06: Grupeaza doar bonurile active pe magazin si calculeaza totalurile")
    void shouldSumActiveVouchersByStoreAndOverall() {
        List<Voucher> vouchers = List.of(
                createVoucher("Lidl", "10.00", false, "2026-12-31T23:59:59Z"),
                createVoucher("Lidl", "5.50", false, "2026-12-08T23:59:59Z"),
                createVoucher("Kaufland", "4.00", false, "2026-12-31T23:59:59Z"),
                createVoucher("Lidl", "20.00", true, "2026-12-31T23:59:59Z"),
                createVoucher("Kaufland", "30.00", false, "2026-12-06T23:59:59Z")
        );

        VoucherTotalsResponse result = calculator.calculate(vouchers, now);

        assertEquals(0, new BigDecimal("19.50").compareTo(result.totalAmount()));
        assertEquals(2, result.storeTotals().size());
        assertEquals("Kaufland", result.storeTotals().get(0).storeName());
        assertEquals(0, new BigDecimal("4.00").compareTo(result.storeTotals().get(0).totalAmount()));
        assertEquals("Lidl", result.storeTotals().get(1).storeName());
        assertEquals(0, new BigDecimal("15.50").compareTo(result.storeTotals().get(1).totalAmount()));
    }

    @Test
    @DisplayName("US-12A: Calculeaza economiile istorice din toate bonurile")
    void shouldSumAllVoucherValuesForLifetimeSavings() {
        List<Voucher> vouchers = List.of(
                createVoucher("Lidl", "10.00", false, "2026-12-31T23:59:59Z"),
                createVoucher("Kaufland", "20.00", true, "2026-12-31T23:59:59Z"),
                createVoucher("Lidl", "30.00", false, "2026-12-06T23:59:59Z")
        );

        VoucherTotalsResponse result = calculator.calculate(vouchers, now);

        assertEquals(0, new BigDecimal("60.00").compareTo(result.totalSaved()));
        assertEquals(0, new BigDecimal("10.00").compareTo(result.totalAmount()));
    }

    @Test
    @DisplayName("US-06: Exclude bonul expirat exact la momentul curent")
    void shouldExcludeVoucherExpiringAtCurrentInstant() {
        Voucher voucher = createVoucher("Lidl", "2.50", false, now.toString());

        VoucherTotalsResponse result = calculator.calculate(List.of(voucher), now);

        assertEquals(0, BigDecimal.ZERO.compareTo(result.totalAmount()));
        assertEquals(List.of(), result.storeTotals());
    }

    @Test
    @DisplayName("US-06: Returneaza total zero cand utilizatorul nu are bonuri")
    void shouldReturnZeroTotalsWhenNoVouchersExist() {
        VoucherTotalsResponse result = calculator.calculate(List.of(), now);

        assertEquals(0, BigDecimal.ZERO.compareTo(result.totalAmount()));
        assertEquals(0, BigDecimal.ZERO.compareTo(result.totalSaved()));
        assertEquals(List.of(), result.storeTotals());
    }

    @Test
    @DisplayName("US-09: Exclude bonul marcat expirat in baza de date din soldul disponibil dar il pastreaza in total economisit")
    void shouldExcludePersistedExpiredVoucherFromAvailableBalance() {
        Voucher expiredByCron = createVoucher("Lidl", "7.50", false, "2026-12-31T23:59:59Z");
        expiredByCron.setExpired(true);

        VoucherTotalsResponse result = calculator.calculate(List.of(expiredByCron), now);

        assertEquals(0, BigDecimal.ZERO.compareTo(result.totalAmount()));
        assertEquals(0, new BigDecimal("7.50").compareTo(result.totalSaved()));
        assertEquals(List.of(), result.storeTotals());
    }

    private Voucher createVoucher(String storeName, String amount, boolean used, String expiryDate) {
        Voucher voucher = new Voucher();
        voucher.setValue(new BigDecimal(amount));
        voucher.setUsed(used);
        voucher.setExpiryDate(Instant.parse(expiryDate));
        voucher.setBusinessStore(new BusinessStore(storeName, "REG-" + storeName));
        return voucher;
    }
}
