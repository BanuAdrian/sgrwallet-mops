package ro.mops.sgrwallet.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import ro.mops.sgrwallet.model.AuditLog;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {
    List<AuditLog> findAllByOrderByTimestampDescIdDesc();
}
