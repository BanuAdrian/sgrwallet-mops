package ro.mops.sgrwallet.controller;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import ro.mops.sgrwallet.dto.AdminUserResponse;
import ro.mops.sgrwallet.service.AdminUserService;

@RestController
@RequestMapping("/api/admin/users")
public class AdminUserController {
    private final AdminUserService adminUserService;

    public AdminUserController(AdminUserService adminUserService) {
        this.adminUserService = adminUserService;
    }

    @GetMapping
    public List<AdminUserResponse> getUsers(@RequestParam(defaultValue = "") String search) {
        return adminUserService.getUsers(search);
    }

    @PatchMapping("/{id}/block")
    public AdminUserResponse toggleBlock(@PathVariable Long id, Authentication authentication) {
        return adminUserService.toggleBlock(id, resolveAdminId(authentication));
    }

    @PatchMapping("/{id}/approve")
    public AdminUserResponse approveManager(@PathVariable Long id, Authentication authentication) {
        return adminUserService.approveManager(id, resolveAdminId(authentication));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteUser(@PathVariable Long id, Authentication authentication) {
        adminUserService.deleteUser(id, resolveAdminId(authentication));
        return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
    }

    private Long resolveAdminId(Authentication authentication) {
        if (authentication == null || authentication.getName() == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Autentificarea administratorului este necesară.");
        }
        try {
            return Long.parseLong(authentication.getName());
        } catch (NumberFormatException exception) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Identitatea administratorului este invalidă.");
        }
    }
}
