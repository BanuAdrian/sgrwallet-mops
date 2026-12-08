package ro.mops.sgrwallet.controller;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import ro.mops.sgrwallet.dto.MonthlyLeaderboardEntry;
import ro.mops.sgrwallet.service.MonthlyLeaderboardService;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class MonthlyLeaderboardControllerTest {

    @Test
    @DisplayName("US-13: GET /api/leaderboard/monthly returneaza clasamentul")
    void shouldReturnMonthlyLeaderboard() {
        MonthlyLeaderboardService service = mock(MonthlyLeaderboardService.class);
        List<MonthlyLeaderboardEntry> expected = List.of(
                new MonthlyLeaderboardEntry(1, "a***@example.com", new BigDecimal("12.00"))
        );
        when(service.getMonthlyLeaderboard()).thenReturn(expected);
        MonthlyLeaderboardController controller = new MonthlyLeaderboardController(service);

        ResponseEntity<List<MonthlyLeaderboardEntry>> response = controller.getMonthlyLeaderboard();

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(expected, response.getBody());
        verify(service).getMonthlyLeaderboard();
    }
}
