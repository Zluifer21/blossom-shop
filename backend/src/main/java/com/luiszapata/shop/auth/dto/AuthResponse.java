package com.luiszapata.shop.auth.dto;

import java.time.Instant;

public record AuthResponse(String token, String tokenType, Instant expiresAt, UserResponse user) {
}
