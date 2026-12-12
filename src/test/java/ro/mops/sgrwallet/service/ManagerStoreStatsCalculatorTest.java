package ro.mops.sgrwallet.service;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import ro.mops.sgrwallet.dto.ManagerStoreStatsResponse;
import ro.mops.sgrwallet.model.BusinessStore;
import ro.mops.sgrwallet.model.Voucher;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

class ManagerStoreStatsCalculatorTest {
    private final ManagerStoreStatsCalculator calculator = new ManagerStoreStatsCalculator();

    @Test
    @DisplayName("US-14A: Calculează numărul total și numărul bonurilor reciclate")
    void countsAddedAndRecycledVouchers() {
        List<Voucher> vouchers = List.of(
                voucher("Lidl", "0.50", false),
                voucher("Lidl", "0.50", true),
                voucher("Lidl", "1.00", true)
        );

        ManagerStoreStatsResponse result = calculator.calculate("Lidl", vouchers);

        assertEquals("Lidl", result.storeName());
        assertEquals(3, result.totalVouchers());
        assertEquals(2, result.recycledVouchers());
    }

    @Test
    @DisplayName("US-14A: Returnează statistici zero pentru un magazin fără bonuri")
    void returnsZeroCountsWhenStoreHasNoVouchers() {
        ManagerStoreStatsResponse result = calculator.calculate("Lidl", List.of());

        assertEquals("Lidl", result.storeName());
        assertEquals(0, result.totalVouchers());
        assertEquals(0, result.recycledVouchers());
    }

    private Voucher voucher(String storeName, String amount, boolean used) {
        Voucher voucher = new Voucher();
        voucher.setValue(new BigDecimal(amount));
        voucher.setUsed(used);
        voucher.setBusinessStore(new BusinessStore(storeName, "REG-" + storeName));
        return voucher;
    }
}
