package ro.mops.sgrwallet.repository;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.boot.test.autoconfigure.orm.jpa.TestEntityManager;
import org.springframework.test.util.ReflectionTestUtils;
import ro.mops.sgrwallet.dto.MonthlyLeaderboardRow;
import ro.mops.sgrwallet.model.BusinessStore;
import ro.mops.sgrwallet.model.Role;
import ro.mops.sgrwallet.model.User;
import ro.mops.sgrwallet.model.Voucher;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

@DataJpaTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:leaderboard;MODE=PostgreSQL;NON_KEYWORDS=VALUE;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.flyway.enabled=false",
        "spring.jpa.hibernate.ddl-auto=create-drop"
})
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
class MonthlyLeaderboardQueryTest {

    @Autowired
    private VoucherRepository voucherRepository;

    @Autowired
    private TestEntityManager entityManager;

    @Test
    @DisplayName("US-13: Agreaga bonurile active ale utilizatorilor si exclude alte roluri si luni")
    void shouldRankActiveUsersByVoucherValueForSelectedMonth() {
        Role userRole = entityManager.persistFlushFind(new Role("User"));
        Role managerRole = entityManager.persistFlushFind(new Role("BusinessManager"));
        BusinessStore store = entityManager.persistFlushFind(new BusinessStore("Lidl", "REG-LEADERBOARD"));
        User alice = entityManager.persistFlushFind(new User("alice@example.com", "hash", userRole));
        User bob = entityManager.persistFlushFind(new User("bob@example.com", "hash", userRole));
        User blocked = new User("blocked@example.com", "hash", userRole);
        blocked.setStatus("Blocked");
        blocked = entityManager.persistFlushFind(blocked);
        User manager = entityManager.persistFlushFind(new User("manager@example.com", "hash", managerRole));

        addVoucher("ALICE-1", alice, store, "5.00", "2026-03-01T00:00:00Z");
        addVoucher("ALICE-2", alice, store, "7.00", "2026-03-31T23:59:59Z");
        addVoucher("BOB-1", bob, store, "12.00", "2026-03-15T00:00:00Z");
        addVoucher("BLOCKED-1", blocked, store, "50.00", "2026-03-15T00:00:00Z");
        addVoucher("MANAGER-1", manager, store, "90.00", "2026-03-15T00:00:00Z");
        addVoucher("OUTSIDE-1", alice, store, "100.00", "2026-04-01T00:00:00Z");
        entityManager.flush();

        List<MonthlyLeaderboardRow> ranking = voucherRepository.findMonthlyLeaderboard(
                Instant.parse("2026-03-01T00:00:00Z"),
                Instant.parse("2026-04-01T00:00:00Z")
        );

        assertEquals(2, ranking.size());
        assertEquals(alice.getId(), ranking.get(0).userId());
        assertEquals(0, new BigDecimal("12.00").compareTo(ranking.get(0).totalAmount()));
        assertEquals(bob.getId(), ranking.get(1).userId());
        assertEquals(0, new BigDecimal("12.00").compareTo(ranking.get(1).totalAmount()));
    }

    private void addVoucher(
            String code,
            User user,
            BusinessStore store,
            String amount,
            String addedAt
    ) {
        Voucher voucher = new Voucher();
        voucher.setVoucherCode(code);
        voucher.setValue(new BigDecimal(amount));
        voucher.setExpiryDate(Instant.parse("2027-01-01T00:00:00Z"));
        voucher.setUser(user);
        voucher.setBusinessStore(store);
        ReflectionTestUtils.setField(voucher, "addedDate", Instant.parse(addedAt));
        entityManager.persist(voucher);
    }
}
