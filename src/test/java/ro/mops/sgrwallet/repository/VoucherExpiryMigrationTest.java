package ro.mops.sgrwallet.repository;

import org.h2.jdbcx.JdbcDataSource;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;

class VoucherExpiryMigrationTest {

    @Test
    @DisplayName("US-09: Migrarea V4 adauga is_expired si actualizeaza bonurile nefolosite deja expirate")
    void migrationAddsIsExpiredColumnAndBackfillsOverdueUnusedVouchers() {
        JdbcDataSource dataSource = new JdbcDataSource();
        dataSource.setURL("jdbc:h2:mem:voucher_expiry_migration_" + UUID.randomUUID().toString().replace("-", "")
                + ";MODE=PostgreSQL;DB_CLOSE_DELAY=-1");
        dataSource.setUser("sa");
        dataSource.setPassword("");

        JdbcTemplate jdbcTemplate = new JdbcTemplate(dataSource);
        jdbcTemplate.execute("""
                CREATE TABLE vouchers (
                    voucher_id BIGINT PRIMARY KEY,
                    is_used BOOLEAN NOT NULL DEFAULT FALSE,
                    expiry_date TIMESTAMP WITH TIME ZONE NOT NULL
                )
                """);
        jdbcTemplate.update(
                "INSERT INTO vouchers (voucher_id, is_used, expiry_date) VALUES (?, ?, TIMESTAMP WITH TIME ZONE '2020-01-01 00:00:00+00')",
                1L, false);
        jdbcTemplate.update(
                "INSERT INTO vouchers (voucher_id, is_used, expiry_date) VALUES (?, ?, TIMESTAMP WITH TIME ZONE '2099-01-01 00:00:00+00')",
                2L, false);
        jdbcTemplate.update(
                "INSERT INTO vouchers (voucher_id, is_used, expiry_date) VALUES (?, ?, TIMESTAMP WITH TIME ZONE '2020-01-01 00:00:00+00')",
                3L, true);

        new ResourceDatabasePopulator(new ClassPathResource(
                "db/migration/V4__add_voucher_expired_flag.sql")).execute(dataSource);

        assertEquals(Boolean.TRUE, jdbcTemplate.queryForObject(
                "SELECT is_expired FROM vouchers WHERE voucher_id = 1", Boolean.class));
        assertEquals(Boolean.FALSE, jdbcTemplate.queryForObject(
                "SELECT is_expired FROM vouchers WHERE voucher_id = 2", Boolean.class));
        assertEquals(Boolean.FALSE, jdbcTemplate.queryForObject(
                "SELECT is_expired FROM vouchers WHERE voucher_id = 3", Boolean.class));
    }
}
