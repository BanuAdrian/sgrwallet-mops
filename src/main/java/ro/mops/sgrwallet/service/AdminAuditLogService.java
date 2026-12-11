package ro.mops.sgrwallet.service;

import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ro.mops.sgrwallet.dto.AdminAuditLogResponse;
import ro.mops.sgrwallet.model.AuditLog;
import ro.mops.sgrwallet.repository.AuditLogRepository;

@Service
public class AdminAuditLogService {
    private final AuditLogRepository auditLogRepository;

    public AdminAuditLogService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional(readOnly = true)
    public List<AdminAuditLogResponse> getAuditHistory() {
        return auditLogRepository.findAllByOrderByTimestampDescIdDesc()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    private AdminAuditLogResponse toResponse(AuditLog auditLog) {
        return new AdminAuditLogResponse(
                auditLog.getId(),
                auditLog.getAction(),
                auditLog.getAdminUserEmail(),
                auditLog.getTargetUserEmail(),
                auditLog.getTimestamp(),
                auditLog.getDetails());
    }
}
