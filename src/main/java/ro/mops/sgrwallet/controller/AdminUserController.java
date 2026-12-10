package ro.mops.sgrwallet.controller;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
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
    public AdminUserResponse toggleBlock(@PathVariable Long id) {
        return adminUserService.toggleBlock(id);
    }

    @PatchMapping("/{id}/approve")
    public AdminUserResponse approveManager(@PathVariable Long id) {
        return adminUserService.approveManager(id);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteUser(@PathVariable Long id) {
        adminUserService.deleteUser(id);
        return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
    }
}
