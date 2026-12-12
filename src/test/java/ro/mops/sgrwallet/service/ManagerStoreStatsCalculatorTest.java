package ro.mops.sgrwallet.service;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import ro.mops.sgrwallet.dto.ManagerRecentVoucher;
import ro.mops.sgrwallet.dto.ManagerMonthlyVoucherTrend;
import ro.mops.sgrwallet.dto.ManagerStoreStatsResponse;
import ro.mops.sgrwallet.model.BusinessStore;
import ro.mops.sgrwallet.model.Role;
import ro.mops.sgrwallet.model.User;
import ro.mops.sgrwallet.model.Voucher;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ManagerStoreStatsCalculatorTest {
    private final ManagerStoreStatsCalculator calculator = new ManagerStoreStatsCalculator(
            Clock.fixed(Instant.parse("2025-03-15T12:00:00Z"), ZoneOffset.UTC));

    @Test
    @DisplayName("US-14A: Calculează statisticile agregate și tendința magazinului")
    void calculatesStoreMetricsAndMonthlyTrends() {
        User firstCustomer = customer(101L);
        User secondCustomer = customer(202L);
        List<Voucher> vouchers = List.of(
                voucher("Lidl", "0.50", true, "2024-10-15T12:00:00Z", "2024-12-05T12:00:00Z", firstCustomer),
                voucher("Lidl", "0.50", false, "2024-11-14T12:00:00Z", null, firstCustomer),
                voucher("Lidl", "1.00", true, "2025-03-02T12:00:00Z", "2025-03-04T12:00:00Z", secondCustomer),
                voucher("Lidl", "0.50", false, "2025-03-02T18:00:00Z", null, secondCustomer)
        );

        ManagerStoreStatsResponse result = calculator.calculate("Lidl", vouchers);

        assertEquals("Lidl", result.storeName());
        assertEquals(4, result.totalVouchers());
        assertEquals(2, result.recycledVouchers());
        assertEquals(new BigDecimal("2.50"), result.totalValue());
        assertEquals(new BigDecimal("0.63"), result.averageValue());
        assertEquals(2, result.uniqueCustomers());
        assertEquals(3, result.activeDays());
        assertEquals(List.of(
                new ManagerMonthlyVoucherTrend("2024-10", 1, 0),
                new ManagerMonthlyVoucherTrend("2024-11", 1, 0),
                new ManagerMonthlyVoucherTrend("2024-12", 0, 1),
                new ManagerMonthlyVoucherTrend("2025-01", 0, 0),
                new ManagerMonthlyVoucherTrend("2025-02", 0, 0),
                new ManagerMonthlyVoucherTrend("2025-03", 2, 1)
        ), result.monthlyTrends());
        assertEquals(List.of(
                new ManagerRecentVoucher(Instant.parse("2025-03-02T18:00:00Z"), new BigDecimal("0.50"), false),
                new ManagerRecentVoucher(Instant.parse("2025-03-02T12:00:00Z"), new BigDecimal("1.00"), true),
                new ManagerRecentVoucher(Instant.parse("2024-11-14T12:00:00Z"), new BigDecimal("0.50"), false),
                new ManagerRecentVoucher(Instant.parse("2024-10-15T12:00:00Z"), new BigDecimal("0.50"), true)
        ), result.recentVouchers());
    }

    @Test
    @DisplayName("US-14A: Returnează statistici zero pentru un magazin fără bonuri")
    void returnsZeroCountsWhenStoreHasNoVouchers() {
        ManagerStoreStatsResponse result = calculator.calculate("Lidl", List.of());

        assertEquals("Lidl", result.storeName());
        assertEquals(0, result.totalVouchers());
        assertEquals(0, result.recycledVouchers());
        assertEquals(new BigDecimal("0.00"), result.totalValue());
        assertEquals(new BigDecimal("0.00"), result.averageValue());
        assertEquals(0, result.uniqueCustomers());
        assertEquals(0, result.activeDays());
        assertEquals(6, result.monthlyTrends().size());
        assertTrue(result.monthlyTrends().stream()
                .allMatch(trend -> trend.addedVouchers() == 0 && trend.recycledVouchers() == 0));
        assertTrue(result.recentVouchers().isEmpty());
    }

    @Test
    @DisplayName("Limitează activitatea recentă la cele mai noi cinci bonuri")
    void returnsOnlyFiveMostRecentVouchers() {
        User customer = customer(303L);
        List<Voucher> vouchers = List.of(
                voucher("Lidl", "0.50", false, "2025-03-01T12:00:00Z", null, customer),
                voucher("Lidl", "0.50", false, "2025-03-02T12:00:00Z", null, customer),
                voucher("Lidl", "0.50", false, "2025-03-03T12:00:00Z", null, customer),
                voucher("Lidl", "0.50", false, "2025-03-04T12:00:00Z", null, customer),
                voucher("Lidl", "0.50", false, "2025-03-05T12:00:00Z", null, customer),
                voucher("Lidl", "0.50", false, "2025-03-06T12:00:00Z", null, customer)
        );

        ManagerStoreStatsResponse result = calculator.calculate("Lidl", vouchers);

        assertEquals(5, result.recentVouchers().size());
        assertEquals(Instant.parse("2025-03-06T12:00:00Z"), result.recentVouchers().get(0).addedDate());
        assertEquals(Instant.parse("2025-03-02T12:00:00Z"), result.recentVouchers().get(4).addedDate());
    }

    private User customer(long id) {
        User user = new User("customer" + id + "@example.com", "hash", new Role("User"));
        ReflectionTestUtils.setField(user, "id", id);
        return user;
    }

    private Voucher voucher(
            String storeName,
            String amount,
            boolean used,
            String addedDate,
            String usedDate,
            User customer) {
        Voucher voucher = new Voucher();
        voucher.setValue(new BigDecimal(amount));
        voucher.setUsed(used);
        ReflectionTestUtils.setField(voucher, "addedDate", Instant.parse(addedDate));
        if (usedDate != null) {
            voucher.setUsedDate(Instant.parse(usedDate));
        }
        voucher.setBusinessStore(new BusinessStore(storeName, "REG-" + storeName));
        voucher.setUser(customer);
        return voucher;
    }
}
