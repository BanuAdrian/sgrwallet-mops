package ro.mops.sgrwallet.service;

import ro.mops.sgrwallet.dto.MonthlyLeaderboardEntry;
import ro.mops.sgrwallet.dto.MonthlyLeaderboardRow;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

public final class MonthlyLeaderboardCalculator {

    public List<MonthlyLeaderboardEntry> rank(List<MonthlyLeaderboardRow> rows) {
        List<MonthlyLeaderboardRow> sortedRows = rows.stream()
                .sorted(Comparator.comparing(MonthlyLeaderboardRow::totalAmount)
                        .reversed()
                        .thenComparing(MonthlyLeaderboardRow::userId))
                .toList();
        List<MonthlyLeaderboardEntry> entries = new ArrayList<>(sortedRows.size());
        for (int index = 0; index < sortedRows.size(); index++) {
            MonthlyLeaderboardRow row = sortedRows.get(index);
            entries.add(new MonthlyLeaderboardEntry(
                    index + 1,
                    maskEmail(row.email()),
                    row.totalAmount()
            ));
        }
        return List.copyOf(entries);
    }

    private static String maskEmail(String email) {
        int separator = email.indexOf('@');
        if (separator <= 0) {
            return "Utilizator";
        }
        return email.charAt(0) + "***" + email.substring(separator);
    }
}
