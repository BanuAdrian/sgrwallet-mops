package ro.mops.sgrwallet.config;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertNotNull;

class CorsConfigTest {
    @Test
    void allowsAdminPatchRequestsFromViteOrigin() {
        ExposedCorsRegistry registry = new ExposedCorsRegistry();
        new CorsConfig().addCorsMappings(registry);

        CorsConfiguration configuration = registry.getConfigurations().get("/api/**");

        assertNotNull(configuration.checkOrigin("http://localhost:5173"));
        assertNotNull(configuration.checkHttpMethod(HttpMethod.PATCH));
    }

    private static class ExposedCorsRegistry extends CorsRegistry {
        Map<String, CorsConfiguration> getConfigurations() {
            return getCorsConfigurations();
        }
    }
}
