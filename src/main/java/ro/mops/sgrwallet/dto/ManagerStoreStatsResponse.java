package ro.mops.sgrwallet.dto;

public record ManagerStoreStatsResponse(
        String storeName,
        long totalVouchers,
        long recycledVouchers
) {
}
