package ro.mops.sgrwallet.service;

import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import ro.mops.sgrwallet.dto.AdminAuditLogResponse;
import ro.mops.sgrwallet.model.AuditLog;
import ro.mops.sgrwallet.repository.AuditLogRepository;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminAuditLogServiceTest {
    @Mock
    private AuditLogRepository auditLogRepository;

    @Test
    void returnsAuditHistoryInRepositoryOrderWithEmailSnapshots() {
        AuditLog auditLog = mock(AuditLog.class);
        Instant timestamp = Instant.parse("2026-12-10T12:30:00Z");
        when(auditLog.getId()).thenReturn(21L);
        when(auditLog.getAction()).thenReturn("USER_DELETED");
        when(auditLog.getAdminUserEmail()).thenReturn("admin@example.com");
        when(auditLog.getTargetUserEmail()).thenReturn("deleted@example.com");
        when(auditLog.getTimestamp()).thenReturn(timestamp);
        when(auditLog.getDetails()).thenReturn("Cont șters");
        when(auditLogRepository.findAllByOrderByTimestampDescIdDesc()).thenReturn(List.of(auditLog));

        AdminAuditLogService service = new AdminAuditLogService(auditLogRepository);

        List<AdminAuditLogResponse> history = service.getAuditHistory();

        assertEquals(List.of(new AdminAuditLogResponse(
                21L,
                "USER_DELETED",
                "admin@example.com",
                "deleted@example.com",
                timestamp,
                "Cont șters")), history);
        verify(auditLogRepository).findAllByOrderByTimestampDescIdDesc();
    }
}
