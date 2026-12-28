package com.luiszapata.shop.auth;

import com.luiszapata.shop.common.SessionExpiredException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RefreshTokenServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-28T12:00:00Z");
    private static final UUID FAMILY = UUID.randomUUID();

    @Mock
    RefreshTokenRepository tokens;

    private RefreshTokenService service;

    @BeforeEach
    void setUp() {
        service = new RefreshTokenService(tokens, Clock.fixed(NOW, ZoneOffset.UTC), Duration.ofDays(7));
    }

    private RefreshToken stored(Instant expiresAt, Instant usedAt) {
        RefreshToken token = new RefreshToken(5L, RefreshTokenService.hash("old"), FAMILY, expiresAt);
        if (usedAt != null) {
            token.markUsed(usedAt);
        }
        when(tokens.findByTokenHash(RefreshTokenService.hash("old"))).thenReturn(Optional.of(token));
        return token;
    }

    @Test
    void start_storesOnlyTheHash() {
        String token = service.start(5L);

        ArgumentCaptor<RefreshToken> saved = ArgumentCaptor.forClass(RefreshToken.class);
        verify(tokens).save(saved.capture());
        assertThat(saved.getValue().getTokenHash()).isEqualTo(RefreshTokenService.hash(token)).isNotEqualTo(token);
        assertThat(saved.getValue().getExpiresAt()).isEqualTo(NOW.plus(Duration.ofDays(7)));
    }

    @Test
    void rotate_usesUpTheTokenAndIssuesAnotherOfTheSameLogin() {
        RefreshToken old = stored(NOW.plusSeconds(60), null);

        RefreshTokenService.Rotation rotation = service.rotate("old");

        assertThat(old.getUsedAt()).isEqualTo(NOW);
        assertThat(rotation.userId()).isEqualTo(5L);
        assertThat(rotation.token()).isNotEqualTo("old");
    }

    @Test
    void rotate_aTokenUsedAgainLater_revokesTheWholeLogin() {
        stored(NOW.plusSeconds(60), NOW.minusSeconds(60));

        assertThatThrownBy(() -> service.rotate("old")).isInstanceOf(SessionExpiredException.class);

        verify(tokens).deleteByFamilyId(FAMILY);
        verify(tokens, never()).save(any());
    }

    @Test
    void rotate_aTokenUsedSecondsAgo_isStillAccepted() {
        stored(NOW.plusSeconds(60), NOW.minusSeconds(2));

        assertThat(service.rotate("old").token()).isNotBlank();
        verify(tokens, never()).deleteByFamilyId(any());
    }

    @Test
    void rotate_anExpiredToken_isRejected() {
        stored(NOW.minusSeconds(1), null);

        assertThatThrownBy(() -> service.rotate("old")).isInstanceOf(SessionExpiredException.class);
    }
}
