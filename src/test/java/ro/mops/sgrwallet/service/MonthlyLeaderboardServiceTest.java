package ro.mops.sgrwallet.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import ro.mops.sgrwallet.dto.MonthlyLeaderboardEntry;
import ro.mops.sgrwallet.dto.MonthlyLeaderboardRow;
import ro.mops.sgrwallet.repository.VoucherRepository;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MonthlyLeaderboardServiceTest {

    @Mock
    private VoucherRepository voucherRepository;

    private MonthlyLeaderboardService service;

    @BeforeEach
    void setUp() {
        service = new MonthlyLeaderboardService(
                voucherRepository,
                Clock.fixed(Instant.parse("2026-03-15T10:00:00Z"), ZoneOffset.UTC)
        );
    }

    @Test
    @DisplayName("US-13: Foloseste intervalul lunii curente pentru clasament")
    void shouldQueryCurrentUtcMonthAndReturnNumberedEntries() {
        Instant startInclusive = Instant.parse("2026-03-01T00:00:00Z");
        Instant endExclusive = Instant.parse("2026-04-01T00:00:00Z");
        when(voucherRepository.findMonthlyLeaderboard(startInclusive, endExclusive))
                .thenReturn(List.of(new MonthlyLeaderboardRow(
                        1L, "alice@example.com", new BigDecimal("12.00")
                )));

        List<MonthlyLeaderboardEntry> result = service.getMonthlyLeaderboard();

        verify(voucherRepository).findMonthlyLeaderboard(startInclusive, endExclusive);
        assertEquals(1, result.size());
        assertEquals(1, result.get(0).rank());
        assertEquals("a***@example.com", result.get(0).displayName());
    }
}
