package com.luiszapata.shop.product;

import java.util.Arrays;
import java.util.Optional;

/**
 * The accepted formats, recognized by their first bytes: the file name and the declared content type
 * are whatever the client says. SVG is left out on purpose, because it can carry scripts.
 */
final class ImageType {

    private static final byte[] JPEG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF};
    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n'};
    private static final byte[] RIFF = {'R', 'I', 'F', 'F'};
    private static final byte[] WEBP = {'W', 'E', 'B', 'P'};

    private ImageType() {
    }

    static Optional<String> detect(byte[] content) {
        if (matches(content, 0, JPEG)) {
            return Optional.of("image/jpeg");
        }
        if (matches(content, 0, PNG)) {
            return Optional.of("image/png");
        }
        if (matches(content, 0, RIFF) && matches(content, 8, WEBP)) {
            return Optional.of("image/webp");
        }
        return Optional.empty();
    }

    private static boolean matches(byte[] content, int offset, byte[] signature) {
        return content.length >= offset + signature.length
                && Arrays.equals(content, offset, offset + signature.length, signature, 0, signature.length);
    }
}
