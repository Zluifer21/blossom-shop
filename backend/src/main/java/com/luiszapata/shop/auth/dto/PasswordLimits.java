package com.luiszapata.shop.auth.dto;

import java.nio.charset.StandardCharsets;

/** bcrypt reads at most 72 bytes, and accented letters or emojis take more than one. */
public final class PasswordLimits {

    public static final int MAX_BYTES = 72;

    private PasswordLimits() {
    }

    public static boolean fits(String password) {
        return password.getBytes(StandardCharsets.UTF_8).length <= MAX_BYTES;
    }
}
