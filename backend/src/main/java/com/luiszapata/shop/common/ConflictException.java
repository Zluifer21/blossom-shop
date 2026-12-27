package com.luiszapata.shop.common;

/** Business rule broken by the current state of the data (taken email, not enough stock). */
public class ConflictException extends RuntimeException {

    private final String code;

    public ConflictException(String code, String message) {
        super(message);
        this.code = code;
    }

    public String getCode() {
        return code;
    }
}
