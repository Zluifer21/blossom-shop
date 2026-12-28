package com.luiszapata.shop.common;

/** The service that keeps the photos failed. */
public class ImageStorageException extends RuntimeException {

    public ImageStorageException(String message, Throwable cause) {
        super(message, cause);
    }
}
