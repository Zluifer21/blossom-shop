package com.luiszapata.shop.auth;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

import java.time.Duration;

/**
 * The cookie that carries the refresh token. HttpOnly keeps it from scripts, SameSite=Strict keeps other
 * sites from sending it, and the path limits it to the authentication endpoints.
 */
@Component
public class SessionCookie {

    public static final String NAME = "shop_refresh";

    private final boolean secure;
    private final Duration lifetime;

    public SessionCookie(@Value("${app.session.cookie-secure}") boolean secure,
                         @Value("${app.session.refresh-expiration}") Duration lifetime) {
        this.secure = secure;
        this.lifetime = lifetime;
    }

    String holding(String token) {
        return build(token, lifetime);
    }

    String cleared() {
        return build("", Duration.ZERO);
    }

    private String build(String value, Duration maxAge) {
        return ResponseCookie.from(NAME, value)
                .httpOnly(true)
                .secure(secure)
                .sameSite("Strict")
                .path("/api/auth")
                .maxAge(maxAge)
                .build()
                .toString();
    }
}
