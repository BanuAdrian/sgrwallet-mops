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

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DataJpaTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:voucher_expiry;MODE=PostgreSQL;NON_KEYWORDS=VALUE;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.flyway.enabled=false",
        "spring.jpa.hibernate.ddl-auto=create-drop"
})
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
class VoucherExpiryRepositoryTest {

    @Autowired
    private VoucherRepository voucherRepository;

    @Autowired
    private TestEntityManager entityManager;

    @Test
    @DisplayName("US-09: Interogarea cron marcheaza doar bonurile nefolosite cu data expirarii depasita")
    void shouldMarkOnlyUnusedOverdueVouchersAsExpired() {
        Role userRole = entityManager.persistFlushFind(new Role("User"));
        BusinessStore store = entityManager.persistFlushFind(new BusinessStore("Lidl", "REG-EXPIRY"));
        User user = entityManager.persistFlushFind(new User("expiry@example.com", "hash", userRole));

        Instant now = Instant.parse("2026-03-15T10:00:00Z");
        Voucher overdueUnused = persistVoucher("EXP-OVERDUE", user, store, "2026-03-14T23:59:59Z", false, false);
        Voucher exactBoundary = persistVoucher("EXP-BOUNDARY", user, store, "2026-03-15T10:00:00Z", false, false);
        Voucher futureActive = persistVoucher("EXP-FUTURE", user, store, "2026-03-15T10:00:01Z", false, false);
        Voucher overdueAlreadyUsed = persistVoucher("EXP-USED", user, store, "2026-03-10T23:59:59Z", true, false);
        Voucher alreadyExpired = persistVoucher("EXP-ALREADY", user, store, "2026-03-01T23:59:59Z", false, true);
        entityManager.flush();

        int updated = voucherRepository.markExpiredVouchers(now);

        assertEquals(2, updated);
        assertTrue(entityManager.find(Voucher.class, overdueUnused.getId()).isExpired());
        assertTrue(entityManager.find(Voucher.class, exactBoundary.getId()).isExpired());
        assertFalse(entityManager.find(Voucher.class, futureActive.getId()).isExpired());
        assertFalse(entityManager.find(Voucher.class, overdueAlreadyUsed.getId()).isExpired());
        assertTrue(entityManager.find(Voucher.class, alreadyExpired.getId()).isExpired());
    }

    private Voucher persistVoucher(
            String code,
            User user,
            BusinessStore store,
            String expiryIso,
            boolean used,
            boolean expired
    ) {
        Voucher voucher = new Voucher();
        voucher.setVoucherCode(code);
        voucher.setValue(new BigDecimal("5.00"));
        voucher.setExpiryDate(Instant.parse(expiryIso));
        voucher.setUsed(used);
        voucher.setExpired(expired);
        voucher.setUser(user);
        voucher.setBusinessStore(store);
        return entityManager.persist(voucher);
    }
}
