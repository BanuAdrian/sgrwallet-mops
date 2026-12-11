package ro.mops.sgrwallet.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.scheduling.support.CronExpression;
import ro.mops.sgrwallet.repository.VoucherRepository;

import java.lang.reflect.Method;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class VoucherExpirySchedulerTest {

    @Mock
    private VoucherRepository voucherRepository;

    private Clock fixedClock;
    private VoucherExpiryScheduler scheduler;

    @BeforeEach
    void setUp() {
        fixedClock = Clock.fixed(Instant.parse("2026-03-15T10:00:00Z"), ZoneOffset.UTC);
        scheduler = new VoucherExpiryScheduler(voucherRepository, fixedClock);
    }

    @Test
    @DisplayName("US-09: Job-ul programat marcheaza ca expirate bonurile cu data depasita folosind ceasul curent")
    void shouldExpireOverdueVouchersUsingCurrentClockInstant() {
        Instant expectedNow = fixedClock.instant();
        when(voucherRepository.markExpiredVouchers(expectedNow)).thenReturn(3);

        int expiredCount = scheduler.expireOverdueVouchers();

        assertEquals(3, expiredCount);
        verify(voucherRepository).markExpiredVouchers(expectedNow);
    }

    @Test
    @DisplayName("US-09: Metoda de expirare automata este configurata cu o expresie cron Spring valida in UTC")
    void shouldDeclareValidScheduledCronAnnotation() throws NoSuchMethodException {
        Method method = VoucherExpiryScheduler.class.getMethod("expireOverdueVouchers");
        Scheduled scheduled = method.getAnnotation(Scheduled.class);

        assertNotNull(scheduled, "Metoda expireOverdueVouchers trebuie adnotata cu @Scheduled");
        assertEquals("UTC", scheduled.zone());

        String cronSpec = scheduled.cron();
        String defaultExpression = cronSpec.contains(":")
                ? cronSpec.substring(cronSpec.indexOf(':') + 1, cronSpec.length() - 1)
                : cronSpec;
        assertTrue(CronExpression.isValidExpression(defaultExpression),
                "Expresia cron implicita trebuie sa fie valida: " + defaultExpression);
    }
}
