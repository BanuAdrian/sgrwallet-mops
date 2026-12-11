package ro.mops.sgrwallet.controller;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ro.mops.sgrwallet.dto.AdminAuditLogResponse;
import ro.mops.sgrwallet.service.AdminAuditLogService;

@RestController
@RequestMapping("/api/admin/audit-logs")
public class AdminAuditLogController {
    private final AdminAuditLogService adminAuditLogService;

    public AdminAuditLogController(AdminAuditLogService adminAuditLogService) {
        this.adminAuditLogService = adminAuditLogService;
    }

    @GetMapping
    public List<AdminAuditLogResponse> getAuditHistory() {
        return adminAuditLogService.getAuditHistory();
    }
}
