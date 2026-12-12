package ro.mops.sgrwallet.dto;

import java.math.BigDecimal;
import java.util.List;

public record ManagerStoreStatsResponse(
        String storeName,
        long totalVouchers,
        long recycledVouchers,
        List<ManagerMonthlyVoucherTrend> monthlyTrends,
        BigDecimal totalValue,
        BigDecimal averageValue,
        long uniqueCustomers,
        long activeDays,
        List<ManagerRecentVoucher> recentVouchers
) {
}
