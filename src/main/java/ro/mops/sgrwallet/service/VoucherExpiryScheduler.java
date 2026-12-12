package ro.mops.sgrwallet.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import ro.mops.sgrwallet.repository.VoucherRepository;

import java.time.Clock;

@Component
public class VoucherExpiryScheduler {

    private static final Logger LOGGER = LoggerFactory.getLogger(VoucherExpiryScheduler.class);

    private final VoucherRepository voucherRepository;
    private final Clock clock;

    @Autowired
    public VoucherExpiryScheduler(VoucherRepository voucherRepository) {
        this(voucherRepository, Clock.systemUTC());
    }

    public VoucherExpiryScheduler(VoucherRepository voucherRepository, Clock clock) {
        this.voucherRepository = voucherRepository;
        this.clock = clock;
    }

    @Scheduled(cron = "${app.voucher.expiry-cron:0 0 * * * *}", zone = "UTC")
    @Transactional
    public int expireOverdueVouchers() {
        int expiredCount = voucherRepository.markExpiredVouchers(clock.instant());
        if (expiredCount > 0) {
            LOGGER.info("Marked {} overdue voucher(s) as expired.", expiredCount);
        }
        return expiredCount;
    }
}
