package com.luiszapata.shop.auth;

import com.luiszapata.shop.common.TooManyAttemptsException;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class LoginAttemptLimiterTest {

    private final Instant start = Instant.parse("2026-01-01T00:00:00Z");
    private final Clock clock = mock(Clock.class);
    private final LoginAttemptLimiter limiter = new LoginAttemptLimiter(clock);

    private void failUpToTheLimit(String key) {
        for (int i = 0; i < LoginAttemptLimiter.MAX_FAILURES; i++) {
            limiter.acquire(key);
        }
    }

    @Test
    void blocksAfterTheLimit_onlyForThatKey_untilTheWindowPasses() {
        when(clock.instant()).thenReturn(start);
        failUpToTheLimit("ana|1");

        assertThatThrownBy(() -> limiter.acquire("ana|1")).isInstanceOf(TooManyAttemptsException.class);
        assertThatCode(() -> limiter.acquire("ana|2")).doesNotThrowAnyException();

        when(clock.instant()).thenReturn(start.plus(LoginAttemptLimiter.WINDOW));
        assertThatCode(() -> limiter.acquire("ana|1")).doesNotThrowAnyException();
    }

    @Test
    void successfulLoginClearsTheCount() {
        when(clock.instant()).thenReturn(start);
        failUpToTheLimit("ana|1");
        limiter.reset("ana|1");

        assertThatCode(() -> limiter.acquire("ana|1")).doesNotThrowAnyException();
    }
}
