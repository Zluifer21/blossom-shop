package com.luiszapata.shop.common;

public class SessionExpiredException extends RuntimeException {

    public SessionExpiredException() {
        super("Your session has expired. Log in again.");
    }
}
