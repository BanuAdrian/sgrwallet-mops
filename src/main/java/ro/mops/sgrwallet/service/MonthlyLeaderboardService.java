package ro.mops.sgrwallet.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ro.mops.sgrwallet.dto.MonthlyLeaderboardEntry;
import ro.mops.sgrwallet.repository.VoucherRepository;

import java.time.Clock;
import java.time.Instant;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.util.List;

@Service
public class MonthlyLeaderboardService {
    private final VoucherRepository voucherRepository;
    private final Clock clock;
    private final MonthlyLeaderboardCalculator calculator = new MonthlyLeaderboardCalculator();

    @Autowired
    public MonthlyLeaderboardService(VoucherRepository voucherRepository) {
        this(voucherRepository, Clock.systemUTC());
    }

    MonthlyLeaderboardService(VoucherRepository voucherRepository, Clock clock) {
        this.voucherRepository = voucherRepository;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<MonthlyLeaderboardEntry> getMonthlyLeaderboard() {
        YearMonth currentMonth = YearMonth.now(clock);
        Instant startInclusive = currentMonth.atDay(1).atStartOfDay(ZoneOffset.UTC).toInstant();
        Instant endExclusive = currentMonth.plusMonths(1).atDay(1).atStartOfDay(ZoneOffset.UTC).toInstant();
        return calculator.rank(voucherRepository.findMonthlyLeaderboard(startInclusive, endExclusive));
    }
}
