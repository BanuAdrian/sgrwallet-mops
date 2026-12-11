package ro.mops.sgrwallet.dto;

import java.time.Instant;

public record AdminAuditLogResponse(
        Long id,
        String action,
        String adminUserEmail,
        String targetUserEmail,
        Instant timestamp,
        String details) {
}
