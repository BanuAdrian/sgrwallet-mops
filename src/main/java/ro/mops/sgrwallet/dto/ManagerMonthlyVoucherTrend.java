package ro.mops.sgrwallet.dto;

public record ManagerMonthlyVoucherTrend(
        String month,
        long addedVouchers,
        long recycledVouchers
) {
}
