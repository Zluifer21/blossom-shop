package com.luiszapata.shop.auth;

import com.luiszapata.shop.common.SessionExpiredException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;

/**
 * Refresh tokens are random, single use and rotated: each one is exchanged for the next. Seeing a used
 * one again means somebody kept a copy, so every token of that login is revoked.
 */
@Service
public class RefreshTokenService {

    /** A reload can abort a refresh before the new cookie arrives, so the old token works a moment longer. */
    static final Duration REUSE_LEEWAY = Duration.ofSeconds(10);

    private static final SecureRandom RANDOM = new SecureRandom();

    private final RefreshTokenRepository tokens;
    private final Clock clock;
    private final Duration lifetime;

    public RefreshTokenService(RefreshTokenRepository tokens, Clock clock,
                               @Value("${app.session.refresh-expiration}") Duration lifetime) {
        this.tokens = tokens;
        this.clock = clock;
        this.lifetime = lifetime;
    }

    public record Rotation(Long userId, String token) {
    }

    /** For a new login. */
    @Transactional
    public String start(Long userId) {
        tokens.deleteByUserIdAndExpiresAtBefore(userId, clock.instant());
        return create(userId, UUID.randomUUID());
    }

    /** The revocation has to be committed although the request is rejected. */
    @Transactional(noRollbackFor = SessionExpiredException.class)
    public Rotation rotate(String token) {
        Instant now = clock.instant();
        RefreshToken current = tokens.findByTokenHash(hash(token)).orElseThrow(SessionExpiredException::new);
        if (!current.getExpiresAt().isAfter(now)) {
            throw new SessionExpiredException();
        }
        if (current.getUsedAt() == null) {
            current.markUsed(now);
        } else if (current.getUsedAt().plus(REUSE_LEEWAY).isBefore(now)) {
            tokens.deleteByFamilyId(current.getFamilyId());
            throw new SessionExpiredException();
        }
        return new Rotation(current.getUserId(), create(current.getUserId(), current.getFamilyId()));
    }

    /** Logout: the whole login stops working, not only the latest token. */
    @Transactional
    public void end(String token) {
        tokens.findByTokenHash(hash(token)).ifPresent(found -> tokens.deleteByFamilyId(found.getFamilyId()));
    }

    private String create(Long userId, UUID family) {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        tokens.save(new RefreshToken(userId, hash(token), family, clock.instant().plus(lifetime)));
        return token;
    }

    /** A fast hash is enough: the token is 256 random bits, not a password that could be guessed. */
    static String hash(String token) {
        try {
            return HexFormat.of().formatHex(
                    MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
