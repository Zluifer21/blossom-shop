package com.luiszapata.shop.security;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;

/**
 * @param secret     Base64-encoded HMAC key, at least 256 bits once decoded
 * @param expiration how long an access token stays valid
 * @param issuer     value of the iss claim
 */
@ConfigurationProperties(prefix = "app.jwt")
public record JwtProperties(String secret, Duration expiration, String issuer) {
}
