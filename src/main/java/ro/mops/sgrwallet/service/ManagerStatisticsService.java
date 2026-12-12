package ro.mops.sgrwallet.service;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import ro.mops.sgrwallet.dto.ManagerStoreStatsResponse;
import ro.mops.sgrwallet.model.User;
import ro.mops.sgrwallet.repository.UserRepository;
import ro.mops.sgrwallet.repository.VoucherRepository;

@Service
public class ManagerStatisticsService {
    private final UserRepository userRepository;
    private final VoucherRepository voucherRepository;
    private final ManagerStoreStatsCalculator calculator;

    public ManagerStatisticsService(
            UserRepository userRepository,
            VoucherRepository voucherRepository,
            ManagerStoreStatsCalculator calculator) {
        this.userRepository = userRepository;
        this.voucherRepository = voucherRepository;
        this.calculator = calculator;
    }

    @Transactional(readOnly = true)
    public ManagerStoreStatsResponse getStoreStatistics(Long managerId) {
        User manager = userRepository.findById(managerId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Contul managerului nu a fost găsit."));
        if (manager.getManagedStore() == null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Contul managerului nu are un magazin asociat.");
        }

        var store = manager.getManagedStore();
        return calculator.calculate(
                store.getName(),
                voucherRepository.findByBusinessStoreId(store.getId()));
    }
}
