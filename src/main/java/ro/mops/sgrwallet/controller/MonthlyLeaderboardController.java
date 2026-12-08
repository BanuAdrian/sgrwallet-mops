package ro.mops.sgrwallet.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ro.mops.sgrwallet.dto.MonthlyLeaderboardEntry;
import ro.mops.sgrwallet.service.MonthlyLeaderboardService;

import java.util.List;

@RestController
@RequestMapping("/api/leaderboard")
public class MonthlyLeaderboardController {
    private final MonthlyLeaderboardService monthlyLeaderboardService;

    public MonthlyLeaderboardController(MonthlyLeaderboardService monthlyLeaderboardService) {
        this.monthlyLeaderboardService = monthlyLeaderboardService;
    }

    @GetMapping("/monthly")
    public ResponseEntity<List<MonthlyLeaderboardEntry>> getMonthlyLeaderboard() {
        return ResponseEntity.ok(monthlyLeaderboardService.getMonthlyLeaderboard());
    }
}
