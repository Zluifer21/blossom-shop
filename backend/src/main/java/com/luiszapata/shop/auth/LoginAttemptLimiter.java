package com.luiszapata.shop.auth;

import com.luiszapata.shop.common.TooManyAttemptsException;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Blocks an email and client address pair after several failed logins. Keyed on both, so someone else
 * can't lock a user out. Kept in memory: with several instances this would move to a shared store.
 */
@Component
public class LoginAttemptLimiter {

    static final int MAX_FAILURES = 5;
    static final Duration WINDOW = Duration.ofMinutes(15);
    private static final int CLEANUP_SIZE = 10_000;

    private final Map<String, Failures> failures = new ConcurrentHashMap<>();
    private final Clock clock;

    public LoginAttemptLimiter(Clock clock) {
        this.clock = clock;
    }

    /**
     * Counts the attempt before the password is checked, so parallel guesses can't slip past the limit.
     * A successful login clears the count with {@link #reset}.
     */
    public void acquire(String key) {
        Instant now = clock.instant();
        if (failures.size() > CLEANUP_SIZE) {
            failures.values().removeIf(entry -> !entry.until().isAfter(now));
        }
        Failures current = failures.compute(key, (ignored, previous) ->
                previous == null || !previous.until().isAfter(now)
                        ? new Failures(1, now.plus(WINDOW))
                        : new Failures(previous.count() + 1, previous.until()));
        if (current.count() > MAX_FAILURES) {
            throw new TooManyAttemptsException(Duration.between(now, current.until()));
        }
    }

    public void reset(String key) {
        failures.remove(key);
    }

    private record Failures(int count, Instant until) {
    }
}
