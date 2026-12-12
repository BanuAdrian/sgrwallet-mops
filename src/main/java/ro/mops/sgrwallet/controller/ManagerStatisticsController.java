package ro.mops.sgrwallet.controller;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import ro.mops.sgrwallet.dto.ManagerStoreStatsResponse;
import ro.mops.sgrwallet.service.ManagerStatisticsService;

@RestController
@RequestMapping("/api/manager/statistics")
public class ManagerStatisticsController {
    private final ManagerStatisticsService managerStatisticsService;

    public ManagerStatisticsController(ManagerStatisticsService managerStatisticsService) {
        this.managerStatisticsService = managerStatisticsService;
    }

    @GetMapping
    public ManagerStoreStatsResponse getStatistics(Authentication authentication) {
        if (authentication == null || authentication.getName() == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED, "Autentificarea managerului este necesară.");
        }
        try {
            return managerStatisticsService.getStoreStatistics(Long.parseLong(authentication.getName()));
        } catch (NumberFormatException exception) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED, "Identitatea managerului este invalidă.");
        }
    }
}
