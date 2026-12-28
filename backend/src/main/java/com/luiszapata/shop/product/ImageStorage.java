package com.luiszapata.shop.product;

import java.util.Optional;

/** Where product photos are kept. One photo per product; storing again replaces it. */
public interface ImageStorage {

    /** Returns the address of the stored photo, different on every upload so it can be cached for good. */
    String store(Long productId, byte[] content, String contentType);

    void delete(Long productId);

    /** Only for storages whose photos are served by this API. */
    default Optional<byte[]> read(Long productId) {
        return Optional.empty();
    }
}
