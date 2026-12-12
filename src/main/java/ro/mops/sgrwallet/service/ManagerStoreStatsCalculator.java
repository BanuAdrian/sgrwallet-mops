package ro.mops.sgrwallet.service;

import org.springframework.stereotype.Component;
import ro.mops.sgrwallet.dto.ManagerStoreStatsResponse;
import ro.mops.sgrwallet.model.Voucher;

import java.util.List;

@Component
public final class ManagerStoreStatsCalculator {
    public ManagerStoreStatsResponse calculate(String storeName, List<Voucher> vouchers) {
        long recycledVouchers = vouchers.stream()
                .filter(Voucher::isUsed)
                .count();
        return new ManagerStoreStatsResponse(storeName, vouchers.size(), recycledVouchers);
    }
}
