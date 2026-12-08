package ro.mops.sgrwallet.service;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import ro.mops.sgrwallet.dto.MonthlyVoucherTotal;
import ro.mops.sgrwallet.model.Voucher;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.YearMonth;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class MonthlyVoucherTotalsCalculatorTest {

    private final MonthlyVoucherTotalsCalculator calculator = new MonthlyVoucherTotalsCalculator();

    @Test
    @DisplayName("US-12B: Agregeaza valorile dupa luna adaugarii si completeaza ultimele 12 luni")
    void shouldReturnTwelveMonthlyTotalsUsingVoucherAddedDate() {
        List<Voucher> vouchers = List.of(
                voucherAdded("2025-12-31T23:59:59Z", "100.00"),
                voucherAdded("2026-01-01T00:00:00Z", "2.50"),
                voucherAdded("2026-01-31T23:59:59Z", "1.00"),
                voucherAdded("2026-12-08T10:00:00Z", "4.25")
        );

        List<MonthlyVoucherTotal> result = calculator.calculate(vouchers, YearMonth.of(2026, 12));

        assertEquals(12, result.size());
        assertEquals("2026-01", result.get(0).month());
        assertEquals(0, new BigDecimal("3.50").compareTo(result.get(0).totalAmount()));
        assertEquals("2026-02", result.get(1).month());
        assertEquals(0, BigDecimal.ZERO.compareTo(result.get(1).totalAmount()));
        assertEquals("2026-12", result.get(11).month());
        assertEquals(0, new BigDecimal("4.25").compareTo(result.get(11).totalAmount()));
    }

    private Voucher voucherAdded(String addedDate, String amount) {
        Voucher voucher = mock(Voucher.class);
        when(voucher.getAddedDate()).thenReturn(Instant.parse(addedDate));
        when(voucher.getValue()).thenReturn(new BigDecimal(amount));
        return voucher;
    }
}
