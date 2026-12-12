package ro.mops.sgrwallet.controller;

import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.web.server.ResponseStatusException;
import ro.mops.sgrwallet.dto.ManagerStoreStatsResponse;
import ro.mops.sgrwallet.service.ManagerStatisticsService;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ManagerStatisticsControllerTest {
    private final ManagerStatisticsService service = mock(ManagerStatisticsService.class);
    private final ManagerStatisticsController controller = new ManagerStatisticsController(service);

    @Test
    void derivesManagerIdFromAuthenticatedPrincipal() {
        ManagerStoreStatsResponse expected = new ManagerStoreStatsResponse("Lidl", 10, 4);
        when(service.getStoreStatistics(7L)).thenReturn(expected);

        ManagerStoreStatsResponse result = controller.getStatistics(
                new UsernamePasswordAuthenticationToken("7", null));

        assertSame(expected, result);
        verify(service).getStoreStatistics(7L);
    }

    @Test
    void rejectsNonNumericAuthenticatedPrincipal() {
        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> controller.getStatistics(new UsernamePasswordAuthenticationToken("manager", null)));

        assertEquals(401, exception.getStatusCode().value());
    }
}
