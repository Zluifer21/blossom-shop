package com.luiszapata.shop.product;

import com.luiszapata.shop.common.NotFoundException;
import com.luiszapata.shop.product.dto.ProductResponse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionOperations;

import java.util.function.Consumer;

/** The upload happens outside a transaction, so a slow storage doesn't hold a database connection. */
@Service
public class ProductImageService {

    static final int MAX_BYTES = 2 * 1024 * 1024;

    private final ProductRepository products;
    private final ImageStorage storage;
    private final TransactionOperations transaction;

    public ProductImageService(ProductRepository products, ImageStorage storage, TransactionOperations transaction) {
        this.products = products;
        this.storage = storage;
        this.transaction = transaction;
    }

    public record Photo(String contentType, byte[] content) {
    }

    public Photo get(Long productId) {
        return storage.read(productId)
                .flatMap(content -> ImageType.detect(content).map(type -> new Photo(type, content)))
                .orElseThrow(() -> new NotFoundException("Image of product", productId));
    }

    /** Adds the photo, or replaces the one the product had. */
    public ProductResponse save(Long productId, byte[] content) {
        findProduct(productId); // nothing is uploaded for a product that doesn't exist
        if (content.length > MAX_BYTES) {
            throw new IllegalArgumentException("The image can't be larger than 2 MB");
        }
        String contentType = ImageType.detect(content)
                .orElseThrow(() -> new IllegalArgumentException("Upload a JPEG, PNG or WebP image"));
        String url = storage.store(productId, content, contentType);
        return update(productId, product -> product.setImageUrl(url));
    }

    public ProductResponse delete(Long productId) {
        findProduct(productId);
        storage.delete(productId);
        return update(productId, product -> product.setImageUrl(null));
    }

    private ProductResponse update(Long productId, Consumer<Product> change) {
        return transaction.execute(status -> {
            Product product = findProduct(productId);
            change.accept(product);
            products.flush(); // so the response carries the new version
            return ProductResponse.from(product);
        });
    }

    private Product findProduct(Long id) {
        return products.findWithCategoryById(id).orElseThrow(() -> new NotFoundException("Product", id));
    }
}
