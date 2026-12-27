package com.luiszapata.shop.user;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Creates one admin and one regular user for local demos, hashed with the app's PasswordEncoder.
 * Kept out of the SQL seed so no password hash lives in the migrations.
 */
@Component
@ConditionalOnProperty(prefix = "app.seed", name = "enabled", havingValue = "true")
public class DemoUsersInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoUsersInitializer.class);

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final SeedProperties seed;

    public DemoUsersInitializer(UserRepository users, PasswordEncoder passwordEncoder, SeedProperties seed) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.seed = seed;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        createIfMissing(seed.adminEmail(), seed.adminPassword(), "Demo Admin", Role.ADMIN);
        createIfMissing(seed.userEmail(), seed.userPassword(), "Demo User", Role.USER);
    }

    private void createIfMissing(String email, String password, String name, Role role) {
        if (email == null || password == null || users.existsByEmailIgnoreCase(email)) {
            return;
        }
        users.save(new User(email.toLowerCase(), passwordEncoder.encode(password), name, role));
        log.info("Created demo {} account {}", role, email);
    }

    @ConfigurationProperties(prefix = "app.seed")
    public record SeedProperties(boolean enabled, String adminEmail, String adminPassword,
                                 String userEmail, String userPassword) {
    }
}
