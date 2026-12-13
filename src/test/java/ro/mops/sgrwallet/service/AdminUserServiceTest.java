package ro.mops.sgrwallet.service;

import java.util.Optional;
import org.mockito.ArgumentCaptor;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.InOrder;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import ro.mops.sgrwallet.model.AuditLog;
import ro.mops.sgrwallet.model.BusinessStore;
import ro.mops.sgrwallet.model.Role;
import ro.mops.sgrwallet.model.User;
import ro.mops.sgrwallet.repository.AuditLogRepository;
import ro.mops.sgrwallet.repository.BusinessStoreRepository;
import ro.mops.sgrwallet.repository.UserRepository;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminUserServiceTest {
    @Mock
    private UserRepository userRepository;

    @Mock
    private AuditLogRepository auditLogRepository;

    @Mock
    private BusinessStoreRepository businessStoreRepository;

    @InjectMocks
    private AdminUserService adminUserService;

    @Test
    void toggleBlockSwitchesBetweenActiveAndBlockedAndLogsEachTransition() {
        User user = new User("user@example.com", "secret-hash", new Role("User"));
        User admin = new User("admin@example.com", "secret-hash", new Role("Admin"));
        user.setStatus("ACTIVE");
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        when(userRepository.findById(9L)).thenReturn(Optional.of(admin));

        var blocked = adminUserService.toggleBlock(1L, 9L);
        assertEquals("BLOCKED", blocked.status());
        assertEquals("user@example.com", blocked.name());
        assertEquals("User", blocked.role());
        assertAuditEvent("USER_BLOCKED", user, admin, "ACTIVE -> BLOCKED");

        var active = adminUserService.toggleBlock(1L, 9L);
        assertEquals("ACTIVE", active.status());
        assertAuditEvent("USER_UNBLOCKED", user, admin, "BLOCKED -> ACTIVE");
    }

    @Test
    void pendingUsersCannotBeToggled() {
        User user = new User("manager@example.com", "secret-hash", new Role("MANAGER"));
        user.setStatus("PENDING");
        when(userRepository.findById(2L)).thenReturn(Optional.of(user));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> adminUserService.toggleBlock(2L, 9L));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(auditLogRepository, never()).save(any(AuditLog.class));
    }

    @Test
    void administratorCannotBlockTheirOwnAccount() {
        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> adminUserService.toggleBlock(9L, 9L));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(userRepository, never()).findById(any());
        verify(auditLogRepository, never()).save(any(AuditLog.class));
    }

    @Test
    void approvingPendingManagerAssociatesItsExistingStoreAndActivatesTheAccount() {
        User user = new User("manager@example.com", "secret-hash", new Role("MANAGER"));
        User admin = new User("admin@example.com", "secret-hash", new Role("Admin"));
        BusinessStore store = new BusinessStore("Lidl", "REG-LIDL");
        user.setStatus("PENDING");
        user.setRequestedStoreName("Lidl");
        when(userRepository.findById(4L)).thenReturn(Optional.of(user));
        when(userRepository.findById(9L)).thenReturn(Optional.of(admin));
        when(businessStoreRepository.findByNameIgnoreCase("Lidl")).thenReturn(Optional.of(store));

        var approved = adminUserService.approveManager(4L, 9L);

        assertEquals("ACTIVE", approved.status());
        assertEquals("ACTIVE", user.getStatus());
        assertSame(store, user.getManagedStore());
        verify(businessStoreRepository, never()).save(any(BusinessStore.class));
        assertAuditEvent("MANAGER_APPROVED", user, admin, "PENDING -> ACTIVE");
    }

    @Test
    void approvingPendingManagerCreatesAndAssociatesStoreWhenItDoesNotExist() {
        User user = new User("manager@example.com", "secret-hash", new Role("MANAGER"));
        User admin = new User("admin@example.com", "secret-hash", new Role("Admin"));
        user.setStatus("PENDING");
        user.setRequestedStoreName("New Store");
        when(userRepository.findById(4L)).thenReturn(Optional.of(user));
        when(userRepository.findById(9L)).thenReturn(Optional.of(admin));
        when(businessStoreRepository.findByNameIgnoreCase("New Store")).thenReturn(Optional.empty());
        when(businessStoreRepository.save(any(BusinessStore.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        var approved = adminUserService.approveManager(4L, 9L);

        assertEquals("ACTIVE", approved.status());
        assertEquals("New Store", user.getManagedStore().getName());
        assertTrue(user.getManagedStore().getRegistryNumber().matches("REG-[0-9a-f]{8}"));
        verify(businessStoreRepository).save(any(BusinessStore.class));
    }

    @Test
    void deletingUserDelegatesToRepositoryAfterCheckingItExists() {
        User user = new User("user@example.com", "secret-hash", new Role("User"));
        User admin = new User("admin@example.com", "secret-hash", new Role("Admin"));
        when(userRepository.findById(3L)).thenReturn(Optional.of(user));
        when(userRepository.findById(9L)).thenReturn(Optional.of(admin));

        adminUserService.deleteUser(3L, 9L);

        InOrder deletionOrder = inOrder(auditLogRepository, userRepository);
        deletionOrder.verify(auditLogRepository).save(any(AuditLog.class));
        deletionOrder.verify(userRepository).delete(user);
        ArgumentCaptor<AuditLog> auditLogCaptor = ArgumentCaptor.forClass(AuditLog.class);
        verify(auditLogRepository).save(auditLogCaptor.capture());
        AuditLog auditLog = auditLogCaptor.getValue();
        assertEquals("USER_DELETED", auditLog.getAction());
        assertNull(auditLog.getTargetUser());
        assertEquals(user.getEmail(), auditLog.getTargetUserEmail());
        assertSame(admin, auditLog.getAdminUser());
        assertEquals("Cont șters", auditLog.getDetails());
    }

    @Test
    void administratorCannotDeleteTheirOwnAccount() {
        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> adminUserService.deleteUser(9L, 9L));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(auditLogRepository, never()).save(any(AuditLog.class));
        verify(userRepository, never()).delete(any(User.class));
    }

    private void assertAuditEvent(String action, User target, User admin, String details) {
        ArgumentCaptor<AuditLog> auditLogCaptor = ArgumentCaptor.forClass(AuditLog.class);
        verify(auditLogRepository, atLeastOnce()).save(auditLogCaptor.capture());
        AuditLog auditLog = auditLogCaptor.getValue();
        assertEquals(action, auditLog.getAction());
        assertSame(target, auditLog.getTargetUser());
        assertSame(admin, auditLog.getAdminUser());
        assertEquals(target.getEmail(), auditLog.getTargetUserEmail());
        assertEquals(admin.getEmail(), auditLog.getAdminUserEmail());
        assertEquals(details, auditLog.getDetails());
    }
}
