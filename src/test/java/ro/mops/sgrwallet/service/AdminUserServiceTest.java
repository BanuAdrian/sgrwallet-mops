package ro.mops.sgrwallet.service;

import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import ro.mops.sgrwallet.model.Role;
import ro.mops.sgrwallet.model.User;
import ro.mops.sgrwallet.repository.UserRepository;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminUserServiceTest {
    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private AdminUserService adminUserService;

    @Test
    void toggleBlockSwitchesBetweenActiveAndBlocked() {
        User user = new User("user@example.com", "secret-hash", new Role("User"));
        user.setStatus("ACTIVE");
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));

        var blocked = adminUserService.toggleBlock(1L);
        assertEquals("BLOCKED", blocked.status());
        assertEquals("user@example.com", blocked.name());
        assertEquals("User", blocked.role());

        var active = adminUserService.toggleBlock(1L);
        assertEquals("ACTIVE", active.status());
    }

    @Test
    void pendingUsersCannotBeToggled() {
        User user = new User("manager@example.com", "secret-hash", new Role("MANAGER"));
        user.setStatus("PENDING");
        when(userRepository.findById(2L)).thenReturn(Optional.of(user));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> adminUserService.toggleBlock(2L));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
    }

    @Test
    void approvingPendingManagerActivatesTheAccount() {
        User user = new User("manager@example.com", "secret-hash", new Role("MANAGER"));
        user.setStatus("PENDING");
        when(userRepository.findById(4L)).thenReturn(Optional.of(user));

        var approved = adminUserService.approveManager(4L);

        assertEquals("ACTIVE", approved.status());
        assertEquals("ACTIVE", user.getStatus());
    }

    @Test
    void deletingUserDelegatesToRepositoryAfterCheckingItExists() {
        User user = new User("user@example.com", "secret-hash", new Role("User"));
        when(userRepository.findById(3L)).thenReturn(Optional.of(user));

        adminUserService.deleteUser(3L);

        verify(userRepository).delete(user);
    }
}
