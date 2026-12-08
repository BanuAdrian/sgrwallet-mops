package ro.mops.sgrwallet.dto;

import java.math.BigDecimal;

public record MonthlyLeaderboardEntry(int rank, String displayName, BigDecimal totalAmount) {
}
