package com.luiszapata.shop.product;

import java.util.Optional;

/** Where product photos are kept. One photo per product; storing again replaces it. */
public interface ImageStorage {

    /** Returns the address of the stored photo, different on every upload so it can be cached for good. */
    String store(Long productId, byte[] content, String contentType);

    void delete(Long productId);

    /**
     * Takes a copy of a photo found at another address, keeping the one already stored for the product.
     * Storages that don't copy just return the address.
     */
    default String copy(Long productId, String sourceUrl) {
        return sourceUrl;
    }

    /** Only for storages whose photos are served by this API. */
    default Optional<byte[]> read(Long productId) {
        return Optional.empty();
    }
}
