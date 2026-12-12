package ro.mops.sgrwallet.repository;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.boot.test.autoconfigure.orm.jpa.TestEntityManager;
import ro.mops.sgrwallet.model.BusinessStore;
import ro.mops.sgrwallet.model.Role;
import ro.mops.sgrwallet.model.User;
import ro.mops.sgrwallet.model.Voucher;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

@DataJpaTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:manager_voucher_stats;MODE=PostgreSQL;NON_KEYWORDS=VALUE;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.flyway.enabled=false",
        "spring.jpa.hibernate.ddl-auto=create-drop"
})
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
class ManagerVoucherStatisticsRepositoryTest {
    @Autowired
    private VoucherRepository voucherRepository;

    @Autowired
    private TestEntityManager entityManager;

    @Test
    @DisplayName("US-14A: Interogarea statisticilor returnează doar bonurile magazinului cerut")
    void findsVouchersOnlyForRequestedStore() {
        Role userRole = entityManager.persistFlushFind(new Role("User"));
        BusinessStore managedStore = entityManager.persistFlushFind(
                new BusinessStore("Lidl", "REG-MANAGER-LIDL"));
        BusinessStore otherStore = entityManager.persistFlushFind(
                new BusinessStore("Carrefour", "REG-MANAGER-CARREFOUR"));
        User customer = entityManager.persistFlushFind(new User("customer@example.com", "hash", userRole));
        persistVoucher("LIDL-1", customer, managedStore);
        persistVoucher("LIDL-2", customer, managedStore);
        persistVoucher("CARREFOUR-1", customer, otherStore);
        entityManager.flush();

        List<Voucher> vouchers = voucherRepository.findByBusinessStoreId(managedStore.getId());

        assertEquals(2, vouchers.size());
        assertEquals(List.of("LIDL-1", "LIDL-2"),
                vouchers.stream().map(Voucher::getVoucherCode).sorted().toList());
    }

    private void persistVoucher(String code, User user, BusinessStore store) {
        Voucher voucher = new Voucher();
        voucher.setVoucherCode(code);
        voucher.setValue(new BigDecimal("0.50"));
        voucher.setExpiryDate(Instant.parse("2027-01-01T23:59:59Z"));
        voucher.setUser(user);
        voucher.setBusinessStore(store);
        entityManager.persist(voucher);
    }
}
