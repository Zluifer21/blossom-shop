package com.luiszapata.shop.security;

import com.luiszapata.shop.TestData;
import com.luiszapata.shop.config.JwtConfig;
import com.luiszapata.shop.user.Role;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;

import javax.crypto.SecretKey;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Base64;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Issues a real token and validates it with the same decoder the API uses. */
class TokenServiceTest {

    private static final String SECRET = Base64.getEncoder().encodeToString("0123456789abcdef0123456789abcdef".getBytes());
    private final JwtConfig config = new JwtConfig();
    private final JwtProperties properties = new JwtProperties(SECRET, Duration.ofMinutes(60), "shop-api");
    private final SecretKey key = config.jwtSigningKey(properties);
    private final JwtDecoder decoder = config.jwtDecoder(key, properties);

    @Test
    void issuedToken_isAcceptedByTheDecoderAndCarriesRolesAsAuthorities() {
        TokenService service = new TokenService(config.jwtEncoder(key), properties, Clock.systemUTC());

        TokenService.IssuedToken token = service.issue(TestData.user(42, Role.ADMIN));
        Jwt jwt = decoder.decode(token.value());

        assertThat(jwt.getSubject()).isEqualTo("42");
        assertThat(CurrentUser.id(jwt)).isEqualTo(42L);
        assertThat(jwt.getClaimAsString("email")).isEqualTo("user42@test.dev");
        assertThat(jwt.getExpiresAt()).isEqualTo(token.expiresAt());
        assertThat(config.jwtAuthenticationConverter().convert(jwt).getAuthorities())
                .extracting("authority").contains("ROLE_ADMIN");
    }

    @Test
    void expiredToken_isRejected() {
        Clock twoHoursAgo = Clock.fixed(Instant.now().minus(Duration.ofHours(2)), ZoneOffset.UTC);
        TokenService service = new TokenService(config.jwtEncoder(key), properties, twoHoursAgo);

        String token = service.issue(TestData.user(1, Role.USER)).value();

        assertThatThrownBy(() -> decoder.decode(token)).isInstanceOf(JwtException.class);
    }

    @Test
    void tokenSignedWithAnotherKey_isRejected() {
        JwtProperties other = new JwtProperties(
                Base64.getEncoder().encodeToString("another-key-another-key-another!".getBytes()), Duration.ofMinutes(5), "shop-api");
        SecretKey otherKey = config.jwtSigningKey(other);
        String token = new TokenService(config.jwtEncoder(otherKey), other, Clock.systemUTC())
                .issue(TestData.user(1, Role.USER)).value();

        assertThatThrownBy(() -> decoder.decode(token)).isInstanceOf(JwtException.class);
    }

    @Test
    void shortOrMissingSecret_failsAtStartup() {
        assertThatThrownBy(() -> config.jwtSigningKey(new JwtProperties(null, Duration.ofMinutes(5), "x")))
                .isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> config.jwtSigningKey(new JwtProperties(
                Base64.getEncoder().encodeToString("short".getBytes()), Duration.ofMinutes(5), "x")))
                .isInstanceOf(IllegalStateException.class);
    }
}
