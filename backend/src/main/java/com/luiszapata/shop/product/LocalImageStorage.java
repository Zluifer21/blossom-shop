package com.luiszapata.shop.product;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.util.Optional;

/** Keeps photos in a folder, for running locally without a Cloudinary account. */
public class LocalImageStorage implements ImageStorage {

    private final Path folder;
    private final Clock clock;

    public LocalImageStorage(Path folder, Clock clock) {
        this.folder = folder;
        this.clock = clock;
    }

    @Override
    public String store(Long productId, byte[] content, String contentType) {
        try {
            Files.createDirectories(folder);
            Files.write(file(productId), content);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        return "/api/products/" + productId + "/image?v=" + clock.millis();
    }

    @Override
    public void delete(Long productId) {
        try {
            Files.deleteIfExists(file(productId));
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    @Override
    public Optional<byte[]> read(Long productId) {
        try {
            return Files.exists(file(productId)) ? Optional.of(Files.readAllBytes(file(productId))) : Optional.empty();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /** The name is a number, so a request can't point outside the folder. */
    private Path file(Long productId) {
        return folder.resolve(String.valueOf(productId));
    }
}
