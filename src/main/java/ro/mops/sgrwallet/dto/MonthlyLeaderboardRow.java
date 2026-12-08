package ro.mops.sgrwallet.dto;

import java.math.BigDecimal;

public record MonthlyLeaderboardRow(Long userId, String email, BigDecimal totalAmount) {
}
