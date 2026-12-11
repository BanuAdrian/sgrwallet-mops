package ro.mops.sgrwallet.repository;

import java.util.UUID;
import org.h2.jdbcx.JdbcDataSource;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;

import static org.junit.jupiter.api.Assertions.assertEquals;

class AuditLogMigrationTest {
    @Test
    void migrationAddsAndBackfillsAuditEmailSnapshots() {
        JdbcDataSource dataSource = new JdbcDataSource();
        dataSource.setURL("jdbc:h2:mem:audit_migration_" + UUID.randomUUID().toString().replace("-", "")
                + ";MODE=PostgreSQL;DB_CLOSE_DELAY=-1");
        dataSource.setUser("sa");
        dataSource.setPassword("");

        JdbcTemplate jdbcTemplate = new JdbcTemplate(dataSource);
        jdbcTemplate.execute("CREATE TABLE users (user_id BIGINT PRIMARY KEY, email VARCHAR(254) NOT NULL)");
        jdbcTemplate.execute(
                "CREATE TABLE audit_logs (id BIGINT PRIMARY KEY, target_user_id BIGINT, admin_user_id BIGINT)");
        jdbcTemplate.update("INSERT INTO users (user_id, email) VALUES (?, ?)", 1L, "admin@example.com");
        jdbcTemplate.update("INSERT INTO users (user_id, email) VALUES (?, ?)", 2L, "target@example.com");
        jdbcTemplate.update(
                "INSERT INTO audit_logs (id, target_user_id, admin_user_id) VALUES (?, ?, ?)",
                1L,
                2L,
                1L);

        new ResourceDatabasePopulator(new ClassPathResource(
                "db/migration/V3__add_audit_log_email_snapshots.sql")).execute(dataSource);

        assertEquals(
                "target@example.com",
                jdbcTemplate.queryForObject(
                        "SELECT target_user_email FROM audit_logs WHERE id = 1", String.class));
        assertEquals(
                "admin@example.com",
                jdbcTemplate.queryForObject(
                        "SELECT admin_user_email FROM audit_logs WHERE id = 1", String.class));
    }
}
