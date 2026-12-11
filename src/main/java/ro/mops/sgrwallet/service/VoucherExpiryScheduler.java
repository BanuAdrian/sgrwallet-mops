package ro.mops.sgrwallet.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import ro.mops.sgrwallet.repository.VoucherRepository;

import java.time.Clock;

@Component
public class VoucherExpiryScheduler {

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

    public int expireOverdueVouchers() {
        return 0;
    }
}
