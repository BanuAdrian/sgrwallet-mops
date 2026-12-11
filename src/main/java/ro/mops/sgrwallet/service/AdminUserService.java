package ro.mops.sgrwallet.service;

import java.util.List;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import ro.mops.sgrwallet.dto.AdminUserResponse;
import ro.mops.sgrwallet.model.AuditLog;
import ro.mops.sgrwallet.model.User;
import ro.mops.sgrwallet.repository.AuditLogRepository;
import ro.mops.sgrwallet.repository.UserRepository;

@Service
public class AdminUserService {
    private final UserRepository userRepository;
    private final AuditLogRepository auditLogRepository;

    public AdminUserService(UserRepository userRepository, AuditLogRepository auditLogRepository) {
        this.userRepository = userRepository;
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional(readOnly = true)
    public List<AdminUserResponse> getUsers(String search) {
        return userRepository.searchByNameOrEmail(search.trim())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public AdminUserResponse toggleBlock(Long id, Long adminId) {
        User user = findUser(id);
        String previousStatus = user.getStatus().toUpperCase(Locale.ROOT);
        if ("ACTIVE".equalsIgnoreCase(user.getStatus())) {
            user.setStatus("BLOCKED");
        } else if ("BLOCKED".equalsIgnoreCase(user.getStatus())) {
            user.setStatus("ACTIVE");
        } else {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Doar conturile active sau blocate pot fi comutate.");
        }
        String newStatus = user.getStatus().toUpperCase(Locale.ROOT);
        logAction(
                "BLOCKED".equals(newStatus) ? "USER_BLOCKED" : "USER_UNBLOCKED",
                user,
                findUser(adminId),
                previousStatus + " -> " + newStatus);
        return toResponse(user);
    }

    @Transactional
    public AdminUserResponse approveManager(Long id, Long adminId) {
        User user = findUser(id);
        if (!"PENDING".equalsIgnoreCase(user.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Doar cererile de cont aflate în așteptare pot fi aprobate.");
        }
        user.setStatus("ACTIVE");
        logAction("MANAGER_APPROVED", user, findUser(adminId), "PENDING -> ACTIVE");
        return toResponse(user);
    }

    @Transactional
    public void deleteUser(Long id, Long adminId) {
        User user = findUser(id);
        logAction("USER_DELETED", user, findUser(adminId), "Cont șters");
        userRepository.delete(user);
    }

    private void logAction(String action, User target, User admin, String details) {
        auditLogRepository.save(new AuditLog(
                action,
                target,
                admin,
                target.getEmail(),
                admin.getEmail(),
                details));
    }

    private User findUser(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Utilizatorul nu a fost găsit."));
    }

    private AdminUserResponse toResponse(User user) {
        String name = user.getRepresentativeName();
        if (name == null || name.isBlank()) {
            name = user.getEmail();
        }
        return new AdminUserResponse(
                user.getId(),
                name,
                user.getRequestedStoreName(),
                user.getEmail(),
                user.getRole().getName(),
                user.getStatus().toUpperCase(Locale.ROOT));
    }
}
