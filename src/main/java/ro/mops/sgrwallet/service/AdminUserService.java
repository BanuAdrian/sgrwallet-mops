package ro.mops.sgrwallet.service;

import java.util.List;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import ro.mops.sgrwallet.dto.AdminUserResponse;
import ro.mops.sgrwallet.model.User;
import ro.mops.sgrwallet.repository.UserRepository;

@Service
public class AdminUserService {
    private final UserRepository userRepository;

    public AdminUserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<AdminUserResponse> getUsers(String search) {
        return userRepository.searchByNameOrEmail(search.trim())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public AdminUserResponse toggleBlock(Long id) {
        User user = findUser(id);
        if ("ACTIVE".equalsIgnoreCase(user.getStatus())) {
            user.setStatus("BLOCKED");
        } else if ("BLOCKED".equalsIgnoreCase(user.getStatus())) {
            user.setStatus("ACTIVE");
        } else {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Doar conturile active sau blocate pot fi comutate.");
        }
        return toResponse(user);
    }

    @Transactional
    public AdminUserResponse approveManager(Long id) {
        User user = findUser(id);
        if (!"PENDING".equalsIgnoreCase(user.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Doar cererile de cont aflate în așteptare pot fi aprobate.");
        }
        user.setStatus("ACTIVE");
        return toResponse(user);
    }

    @Transactional
    public void deleteUser(Long id) {
        userRepository.delete(findUser(id));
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
