package ro.mops.sgrwallet.controller;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.web.server.ResponseStatusException;
import ro.mops.sgrwallet.dto.AdminUserResponse;
import ro.mops.sgrwallet.service.AdminUserService;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminUserControllerTest {
    @Mock
    private AdminUserService adminUserService;

    @InjectMocks
    private AdminUserController adminUserController;

    @Test
    void toggleBlockUsesAuthenticatedAdminIdForAudit() {
        AdminUserResponse expected = new AdminUserResponse(
                12L, "Ana Pop", null, "ana@example.com", "User", "BLOCKED");
        when(adminUserService.toggleBlock(12L, 9L)).thenReturn(expected);

        AdminUserResponse response = adminUserController.toggleBlock(
                12L, new UsernamePasswordAuthenticationToken("9", null));

        assertSame(expected, response);
        verify(adminUserService).toggleBlock(12L, 9L);
    }

    @Test
    void rejectsMissingAdminIdentity() {
        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> adminUserController.toggleBlock(
                        12L, new UsernamePasswordAuthenticationToken("not-an-id", null)));

        assertEquals(HttpStatus.UNAUTHORIZED, exception.getStatusCode());
        verifyNoInteractions(adminUserService);
    }
}
