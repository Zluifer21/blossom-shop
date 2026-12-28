package com.luiszapata.shop.integration;

import org.junit.jupiter.api.Assumptions;
import org.junit.jupiter.api.BeforeAll;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.TestPropertySource;
import org.testcontainers.DockerClientFactory;
import org.testcontainers.postgresql.PostgreSQLContainer;

/**
 * Full Spring context against a real PostgreSQL, with Flyway migrations applied.
 * <p>
 * Uses Testcontainers when Docker is running. Without Docker, set TEST_DB_URL (plus TEST_DB_USERNAME
 * and TEST_DB_PASSWORD) to point at an empty database. With neither, these tests are skipped.
 */
@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
        "app.seed.enabled=true",
        "app.seed.admin-email=admin@shop.dev",
        "app.seed.admin-password=Admin123!",
        "app.seed.user-email=user@shop.dev",
        "app.seed.user-password=User1234!",
        "app.images.cloudinary-url=",
        "app.images.demo-photos=false",
        "app.images.dir=target/test-uploads"
})
public abstract class AbstractIntegrationTest {

    private static final String EXTERNAL_URL = System.getenv("TEST_DB_URL");
    private static final PostgreSQLContainer POSTGRES = startContainerIfPossible();

    private static PostgreSQLContainer startContainerIfPossible() {
        if (EXTERNAL_URL != null || !DockerClientFactory.instance().isDockerAvailable()) {
            return null;
        }
        PostgreSQLContainer container = new PostgreSQLContainer("postgres:16-alpine");
        container.start(); // shared by all integration tests, stopped by Testcontainers at JVM exit
        return container;
    }

    @BeforeAll
    static void requireDatabase() {
        Assumptions.assumeTrue(POSTGRES != null || EXTERNAL_URL != null,
                "Integration tests need Docker or TEST_DB_URL");
    }

    @DynamicPropertySource
    static void datasource(DynamicPropertyRegistry registry) {
        if (POSTGRES != null) {
            registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
            registry.add("spring.datasource.username", POSTGRES::getUsername);
            registry.add("spring.datasource.password", POSTGRES::getPassword);
        } else if (EXTERNAL_URL != null) {
            registry.add("spring.datasource.url", () -> EXTERNAL_URL);
            registry.add("spring.datasource.username", () -> System.getenv().getOrDefault("TEST_DB_USERNAME", "shop"));
            registry.add("spring.datasource.password", () -> System.getenv().getOrDefault("TEST_DB_PASSWORD", "shop"));
        }
    }
}
