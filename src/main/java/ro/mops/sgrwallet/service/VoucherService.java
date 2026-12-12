package ro.mops.sgrwallet.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import ro.mops.sgrwallet.dto.ManualVoucherRequest;
import ro.mops.sgrwallet.dto.MonthlyVoucherTotal;
import ro.mops.sgrwallet.dto.VoucherResponse;
import ro.mops.sgrwallet.dto.VoucherTotalsResponse;
import ro.mops.sgrwallet.exception.DuplicateVoucherException;
import ro.mops.sgrwallet.model.BusinessStore;
import ro.mops.sgrwallet.model.User;
import ro.mops.sgrwallet.model.Voucher;
import ro.mops.sgrwallet.model.VoucherSource;
import ro.mops.sgrwallet.repository.BusinessStoreRepository;
import ro.mops.sgrwallet.repository.UserRepository;
import ro.mops.sgrwallet.repository.VoucherRepository;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.time.format.ResolverStyle;
import java.util.List;
import java.util.UUID;

@Service
public class VoucherService {

    private static final String DUPLICATE_VOUCHER_MESSAGE = "Acest cod de bon exista deja in sistem.";
    private static final List<DateTimeFormatter> STRICT_DATE_FORMATTERS = List.of(
            DateTimeFormatter.ofPattern("uuuu-MM-dd").withResolverStyle(ResolverStyle.STRICT),
            DateTimeFormatter.ofPattern("dd-MM-uuuu").withResolverStyle(ResolverStyle.STRICT)
    );

    private final VoucherRepository voucherRepository;
    private final BusinessStoreRepository businessStoreRepository;
    private final UserRepository userRepository;
    private final Clock clock;
    private final VoucherTotalsCalculator voucherTotalsCalculator = new VoucherTotalsCalculator();
    private final MonthlyVoucherTotalsCalculator monthlyVoucherTotalsCalculator =
            new MonthlyVoucherTotalsCalculator();
    private final VoucherExpiryEvaluator voucherExpiryEvaluator = new VoucherExpiryEvaluator();

    @Autowired
    public VoucherService(VoucherRepository voucherRepository,
                          BusinessStoreRepository businessStoreRepository,
                          UserRepository userRepository) {
        this(voucherRepository, businessStoreRepository, userRepository, Clock.systemUTC());
    }

    public VoucherService(VoucherRepository voucherRepository,
                          BusinessStoreRepository businessStoreRepository,
                          UserRepository userRepository,
                          Clock clock) {
        this.voucherRepository = voucherRepository;
        this.businessStoreRepository = businessStoreRepository;
        this.userRepository = userRepository;
        this.clock = clock;
    }

    @Transactional
    public VoucherResponse addManualVoucher(Long userId, ManualVoucherRequest request) {
        validateMandatoryFields(request);
        Instant expiryInstant = parseAndValidateDates(request);

        String normalizedCode = request.voucherCode().trim();
        ensureVoucherCodeIsUnique(normalizedCode);

        User user = findUserOrThrow(userId);
        BusinessStore store = findOrCreateStore(request.storeName().trim());

        Voucher voucher = new Voucher();
        voucher.setVoucherCode(normalizedCode);
        voucher.setValue(request.amount());
        voucher.setExpiryDate(expiryInstant);
        voucher.setUsed(false);
        voucher.setExpired(false);
        voucher.setSource(VoucherSource.MANUAL);
        voucher.setUser(user);
        voucher.setBusinessStore(store);

        Voucher saved = voucherRepository.save(voucher);
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<VoucherResponse> getUserVouchers(Long userId) {
        return voucherRepository.findByUserIdOrderByAddedDateDesc(userId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public VoucherTotalsResponse getUserVoucherTotals(Long userId) {
        List<Voucher> vouchers = voucherRepository.findByUserIdOrderByAddedDateDesc(userId);
        return voucherTotalsCalculator.calculate(vouchers, clock.instant());
    }

    @Transactional(readOnly = true)
    public List<MonthlyVoucherTotal> getUserMonthlyVoucherTotals(Long userId) {
        YearMonth currentMonth = YearMonth.now(clock);
        YearMonth firstMonth = currentMonth.minusMonths(11);
        Instant startInclusive = firstMonth.atDay(1).atStartOfDay(ZoneOffset.UTC).toInstant();
        Instant endExclusive = currentMonth.plusMonths(1).atDay(1).atStartOfDay(ZoneOffset.UTC).toInstant();
        List<Voucher> vouchers = voucherRepository
                .findByUserIdAndAddedDateGreaterThanEqualAndAddedDateLessThanOrderByAddedDateAsc(
                        userId,
                        startInclusive,
                        endExclusive
                );
        return monthlyVoucherTotalsCalculator.calculate(vouchers, currentMonth);
    }

    @Transactional
    public VoucherResponse markVoucherUsed(Long userId, Long voucherId) {
        Voucher voucher = voucherRepository.findByIdAndUserIdForUpdate(voucherId, userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Bonul nu a fost gasit."
                ));

        ensureVoucherCanBeUsed(voucher);

        voucher.setUsed(true);
        voucher.setUsedDate(clock.instant());
        return toResponse(voucherRepository.save(voucher));
    }

    private void validateMandatoryFields(ManualVoucherRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Datele bonului sunt obligatorii.");
        }
        if (request.voucherCode() == null || request.voucherCode().isBlank()) {
            throw new IllegalArgumentException("Codul bonului este obligatoriu.");
        }
        if (request.storeName() == null || request.storeName().isBlank()) {
            throw new IllegalArgumentException("Numele magazinului este obligatoriu.");
        }
        if (request.amount() == null || request.amount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Suma bonului trebuie sa fie mai mare decat 0.");
        }
        if (request.expiresAt() == null || request.expiresAt().isBlank()) {
            throw new IllegalArgumentException("Data expirarii este obligatorie.");
        }
    }

    private void ensureVoucherCodeIsUnique(String normalizedVoucherCode) {
        if (voucherRepository.existsByVoucherCodeIgnoreCase(normalizedVoucherCode)) {
            throw new DuplicateVoucherException(DUPLICATE_VOUCHER_MESSAGE);
        }
    }

    private void ensureVoucherCanBeUsed(Voucher voucher) {
        if (voucher.isUsed()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Bonul a fost deja folosit.");
        }
        if (voucherExpiryEvaluator.isExpired(voucher, clock.instant())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Bonul a expirat si nu mai poate fi folosit.");
        }
    }

    private Instant parseAndValidateDates(ManualVoucherRequest request) {
        LocalDate expiryDate = parseStrictCalendarDate(request.expiresAt().trim(), "Data expirarii");
        LocalDate today = LocalDate.now(clock);

        if (expiryDate.isBefore(today)) {
            throw new IllegalArgumentException("Data expirarii nu poate fi in trecut (bon expirat).");
        }

        if (request.issuedAt() != null && !request.issuedAt().isBlank()) {
            LocalDate issuedDate = parseStrictCalendarDate(request.issuedAt().trim(), "Data emiterii");
            if (issuedDate.isAfter(expiryDate)) {
                throw new IllegalArgumentException("Data emiterii nu poate fi dupa data expirarii.");
            }
            if (issuedDate.isAfter(today)) {
                throw new IllegalArgumentException("Data emiterii nu poate fi in viitor.");
            }
        }

        return expiryDate.atTime(23, 59, 59).toInstant(ZoneOffset.UTC);
    }

    private LocalDate parseStrictCalendarDate(String rawDate, String fieldLabel) {
        for (DateTimeFormatter formatter : STRICT_DATE_FORMATTERS) {
            try {
                return LocalDate.parse(rawDate, formatter);
            } catch (DateTimeParseException ignored) {
            }
        }
        throw new IllegalArgumentException(fieldLabel + " nu este o data calendaristica valida.");
    }

    private User findUserOrThrow(Long userId) {
        return userRepository.findById(userId)
                .or(() -> userRepository.findAll().stream().findFirst())
                .orElseThrow(() -> new IllegalArgumentException("Utilizatorul nu a fost gasit."));
    }

    private BusinessStore findOrCreateStore(String storeName) {
        return businessStoreRepository.findByNameIgnoreCase(storeName)
                .orElseGet(() -> businessStoreRepository.save(
                        new BusinessStore(storeName, "REG-" + UUID.randomUUID().toString().substring(0, 8))
                ));
    }

    private VoucherResponse toResponse(Voucher voucher) {
        return new VoucherResponse(
                voucher.getId(),
                voucher.getVoucherCode(),
                voucher.getBusinessStore().getName(),
                voucher.getValue(),
                voucher.getExpiryDate(),
                voucher.getAddedDate(),
                voucher.isUsed(),
                voucherExpiryEvaluator.isExpired(voucher, clock.instant()),
                voucher.getSource()
        );
    }
}
