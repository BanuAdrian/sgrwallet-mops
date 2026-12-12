package ro.mops.sgrwallet.service;

import org.springframework.stereotype.Component;
import ro.mops.sgrwallet.dto.ManagerMonthlyVoucherTrend;
import ro.mops.sgrwallet.dto.ManagerRecentVoucher;
import ro.mops.sgrwallet.dto.ManagerStoreStatsResponse;
import ro.mops.sgrwallet.model.Voucher;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.Comparator;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@Component
public final class ManagerStoreStatsCalculator {
    private static final int TREND_MONTHS = 6;
    private static final int RECENT_VOUCHER_LIMIT = 5;

    private final Clock clock;

    public ManagerStoreStatsCalculator() {
        this(Clock.systemUTC());
    }

    public ManagerStoreStatsCalculator(Clock clock) {
        this.clock = clock;
    }

    public ManagerStoreStatsResponse calculate(String storeName, List<Voucher> vouchers) {
        long recycledVouchers = vouchers.stream()
                .filter(Voucher::isUsed)
                .count();
        BigDecimal totalValue = vouchers.stream()
                .map(Voucher::getValue)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);
        long valueCount = vouchers.stream()
                .map(Voucher::getValue)
                .filter(Objects::nonNull)
                .count();
        BigDecimal averageValue = valueCount == 0
                ? BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP)
                : totalValue.divide(BigDecimal.valueOf(valueCount), 2, RoundingMode.HALF_UP);
        long uniqueCustomers = vouchers.stream()
                .map(Voucher::getUser)
                .filter(Objects::nonNull)
                .map(user -> user.getId())
                .filter(Objects::nonNull)
                .distinct()
                .count();

        YearMonth currentMonth = YearMonth.now(clock);
        YearMonth firstMonth = currentMonth.minusMonths(TREND_MONTHS - 1L);
        Instant firstDayInTrend = firstMonth.atDay(1).atStartOfDay(clock.getZone()).toInstant();
        Instant now = clock.instant();
        Map<YearMonth, long[]> monthlyCounts = new LinkedHashMap<>();
        for (int offset = 0; offset < TREND_MONTHS; offset++) {
            monthlyCounts.put(firstMonth.plusMonths(offset), new long[2]);
        }
        List<LocalDate> activeDates = new ArrayList<>();

        for (Voucher voucher : vouchers) {
            if (voucher.getAddedDate() != null) {
                Instant addedDate = voucher.getAddedDate();
                YearMonth addedMonth = YearMonth.from(addedDate.atZone(clock.getZone()));
                long[] counts = monthlyCounts.get(addedMonth);
                if (counts != null) {
                    counts[0]++;
                }
                if (!addedDate.isBefore(firstDayInTrend) && !addedDate.isAfter(now)) {
                    activeDates.add(addedDate.atZone(clock.getZone()).toLocalDate());
                }
            }

            if (voucher.isUsed() && voucher.getUsedDate() != null) {
                YearMonth recycledMonth = YearMonth.from(voucher.getUsedDate().atZone(clock.getZone()));
                long[] counts = monthlyCounts.get(recycledMonth);
                if (counts != null) {
                    counts[1]++;
                }
            }
        }

        List<ManagerMonthlyVoucherTrend> monthlyTrends = new ArrayList<>(TREND_MONTHS);
        monthlyCounts.forEach((month, counts) -> monthlyTrends.add(
                new ManagerMonthlyVoucherTrend(month.toString(), counts[0], counts[1])));
        List<ManagerRecentVoucher> recentVouchers = vouchers.stream()
                .filter(voucher -> voucher.getAddedDate() != null)
                .sorted(Comparator.comparing(Voucher::getAddedDate).reversed())
                .limit(RECENT_VOUCHER_LIMIT)
                .map(voucher -> new ManagerRecentVoucher(
                        voucher.getAddedDate(),
                        voucher.getValue(),
                        voucher.isUsed()))
                .toList();
        return new ManagerStoreStatsResponse(
                storeName,
                vouchers.size(),
                recycledVouchers,
                monthlyTrends,
                totalValue,
                averageValue,
                uniqueCustomers,
                activeDates.stream().distinct().count(),
                recentVouchers);
    }
}
