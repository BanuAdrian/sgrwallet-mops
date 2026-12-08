package ro.mops.sgrwallet.service;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import ro.mops.sgrwallet.dto.MonthlyLeaderboardEntry;
import ro.mops.sgrwallet.dto.MonthlyLeaderboardRow;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

class MonthlyLeaderboardCalculatorTest {

    private final MonthlyLeaderboardCalculator calculator = new MonthlyLeaderboardCalculator();

    @Test
    @DisplayName("US-13: Sorteaza dupa valoare, rezolva egalitatile si mascheaza e-mailurile")
    void shouldRankByAmountThenUserIdAndMaskEmail() {
        List<MonthlyLeaderboardRow> rows = List.of(
                new MonthlyLeaderboardRow(2L, "second@example.com", new BigDecimal("12.00")),
                new MonthlyLeaderboardRow(3L, "third@example.com", new BigDecimal("7.50")),
                new MonthlyLeaderboardRow(1L, "first@example.com", new BigDecimal("12.00"))
        );

        List<MonthlyLeaderboardEntry> result = calculator.rank(rows);

        assertEquals(3, result.size());
        assertEquals(1, result.get(0).rank());
        assertEquals("f***@example.com", result.get(0).displayName());
        assertEquals(0, new BigDecimal("12.00").compareTo(result.get(0).totalAmount()));
        assertEquals(2, result.get(1).rank());
        assertEquals("s***@example.com", result.get(1).displayName());
        assertEquals(3, result.get(2).rank());
        assertEquals("t***@example.com", result.get(2).displayName());
    }
}
