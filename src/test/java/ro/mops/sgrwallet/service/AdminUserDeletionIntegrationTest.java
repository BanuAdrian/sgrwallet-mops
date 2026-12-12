package ro.mops.sgrwallet.service;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.boot.test.autoconfigure.orm.jpa.TestEntityManager;
import org.springframework.context.annotation.Import;
import ro.mops.sgrwallet.model.AuditLog;
import ro.mops.sgrwallet.model.Role;
import ro.mops.sgrwallet.model.User;
import ro.mops.sgrwallet.repository.AuditLogRepository;
import ro.mops.sgrwallet.repository.UserRepository;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;

@DataJpaTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:admin_user_deletion;MODE=PostgreSQL;NON_KEYWORDS=VALUE;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.flyway.enabled=false",
        "spring.jpa.hibernate.ddl-auto=create-drop"
})
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import(AdminUserService.class)
class AdminUserDeletionIntegrationTest {
    @Autowired
    private AdminUserService adminUserService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private AuditLogRepository auditLogRepository;

    @Autowired
    private TestEntityManager entityManager;

    @Test
    @DisplayName("Ștergerea utilizatorului înregistrează auditul fără a păstra referința către cont")
    void deletesUserAndKeepsAuditSnapshot() {
        Role adminRole = entityManager.persistFlushFind(new Role("Admin"));
        Role userRole = entityManager.persistFlushFind(new Role("User"));
        User admin = entityManager.persistFlushFind(new User("admin@example.com", "hash", adminRole));
        User target = entityManager.persistFlushFind(new User("target@example.com", "hash", userRole));
        Long targetId = target.getId();

        adminUserService.deleteUser(targetId, admin.getId());
        entityManager.flush();

        assertFalse(userRepository.existsById(targetId));
        List<AuditLog> auditLogs = auditLogRepository.findAll();
        assertEquals(1, auditLogs.size());
        assertEquals("USER_DELETED", auditLogs.get(0).getAction());
        assertNull(auditLogs.get(0).getTargetUser());
        assertEquals("target@example.com", auditLogs.get(0).getTargetUserEmail());
    }
}
