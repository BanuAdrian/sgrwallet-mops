package ro.mops.sgrwallet.repository;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import ro.mops.sgrwallet.dto.MonthlyLeaderboardRow;
import ro.mops.sgrwallet.model.Voucher;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface VoucherRepository extends JpaRepository<Voucher, Long> {
    boolean existsByVoucherCodeIgnoreCase(String voucherCode);

    List<Voucher> findByUserIdOrderByAddedDateDesc(Long userId);

    List<Voucher> findByBusinessStoreId(Long businessStoreId);

    List<Voucher> findByUserIdAndAddedDateGreaterThanEqualAndAddedDateLessThanOrderByAddedDateAsc(
            Long userId,
            Instant startInclusive,
            Instant endExclusive
    );

    @Query("""
            select new ro.mops.sgrwallet.dto.MonthlyLeaderboardRow(
                walletUser.id,
                walletUser.email,
                sum(voucher.value)
            )
            from Voucher voucher
            join voucher.user walletUser
            where voucher.addedDate >= :startInclusive
                and voucher.addedDate < :endExclusive
                and walletUser.status = 'ACTIVE'
                and walletUser.role.name = 'User'
            group by walletUser.id, walletUser.email
            order by sum(voucher.value) desc, walletUser.id asc
            """)
    List<MonthlyLeaderboardRow> findMonthlyLeaderboard(
            @Param("startInclusive") Instant startInclusive,
            @Param("endExclusive") Instant endExclusive
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select voucher from Voucher voucher where voucher.id = :voucherId and voucher.user.id = :userId")
    Optional<Voucher> findByIdAndUserIdForUpdate(
            @Param("voucherId") Long voucherId,
            @Param("userId") Long userId
    );

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            update Voucher voucher
            set voucher.expired = true
            where voucher.used = false
                and voucher.expired = false
                and voucher.expiryDate <= :now
            """)
    int markExpiredVouchers(@Param("now") Instant now);
}
