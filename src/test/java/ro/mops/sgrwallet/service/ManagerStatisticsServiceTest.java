package ro.mops.sgrwallet.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;
import ro.mops.sgrwallet.dto.ManagerStoreStatsResponse;
import ro.mops.sgrwallet.model.BusinessStore;
import ro.mops.sgrwallet.model.Role;
import ro.mops.sgrwallet.model.User;
import ro.mops.sgrwallet.model.Voucher;
import ro.mops.sgrwallet.repository.UserRepository;
import ro.mops.sgrwallet.repository.VoucherRepository;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ManagerStatisticsServiceTest {
    private UserRepository userRepository;
    private VoucherRepository voucherRepository;
    private ManagerStatisticsService service;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        voucherRepository = mock(VoucherRepository.class);
        service = new ManagerStatisticsService(
                userRepository, voucherRepository, new ManagerStoreStatsCalculator());
    }

    @Test
    @DisplayName("US-14A: Folosește doar bonurile magazinului asociat managerului")
    void loadsStatisticsOnlyForManagersOwnStore() {
        BusinessStore managedStore = store(42L, "Lidl");
        User manager = new User("manager@lidl.ro", "hash", new Role("MANAGER"));
        manager.setManagedStore(managedStore);
        when(userRepository.findById(7L)).thenReturn(Optional.of(manager));
        when(voucherRepository.findByBusinessStoreId(42L)).thenReturn(List.of(
                voucher(managedStore, false),
                voucher(managedStore, true)
        ));

        ManagerStoreStatsResponse result = service.getStoreStatistics(7L);

        assertEquals("Lidl", result.storeName());
        assertEquals(2, result.totalVouchers());
        assertEquals(1, result.recycledVouchers());
        verify(voucherRepository).findByBusinessStoreId(42L);
    }

    @Test
    @DisplayName("US-14A: Respinge managerii fără magazin asociat")
    void rejectsManagerWithoutManagedStore() {
        User manager = new User("manager@example.com", "hash", new Role("MANAGER"));
        when(userRepository.findById(7L)).thenReturn(Optional.of(manager));

        assertThrows(ResponseStatusException.class, () -> service.getStoreStatistics(7L));
    }

    private BusinessStore store(long id, String name) {
        BusinessStore store = new BusinessStore(name, "REG-" + name);
        ReflectionTestUtils.setField(store, "id", id);
        return store;
    }

    private Voucher voucher(BusinessStore store, boolean used) {
        Voucher voucher = new Voucher();
        voucher.setBusinessStore(store);
        voucher.setUsed(used);
        return voucher;
    }
}
