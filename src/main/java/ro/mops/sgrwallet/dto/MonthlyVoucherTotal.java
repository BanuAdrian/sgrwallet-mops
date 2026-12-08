package ro.mops.sgrwallet.dto;

import java.math.BigDecimal;

public record MonthlyVoucherTotal(String month, BigDecimal totalAmount) {
}
