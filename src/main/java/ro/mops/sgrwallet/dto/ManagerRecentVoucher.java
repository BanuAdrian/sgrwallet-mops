package ro.mops.sgrwallet.dto;

import java.math.BigDecimal;
import java.time.Instant;

public record ManagerRecentVoucher(
        Instant addedDate,
        BigDecimal value,
        boolean recycled
) {
}
