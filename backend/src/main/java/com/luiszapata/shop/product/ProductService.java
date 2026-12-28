package com.luiszapata.shop.product;

import com.luiszapata.shop.common.ConflictException;
import com.luiszapata.shop.common.NotFoundException;
import com.luiszapata.shop.product.dto.CategoryResponse;
import com.luiszapata.shop.product.dto.PageResponse;
import com.luiszapata.shop.product.dto.ProductRequest;
import com.luiszapata.shop.product.dto.ProductResponse;
import com.luiszapata.shop.product.dto.ProductSearchCriteria;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ProductService {

    static final int MAX_PAGE_SIZE = 50;
    static final int MAX_PAGE = 100_000;

    private static final Logger log = LoggerFactory.getLogger(ProductService.class);

    private final ProductRepository products;
    private final CategoryRepository categories;

    private final ImageStorage images;

    public ProductService(ProductRepository products, CategoryRepository categories, ImageStorage images) {
        this.products = products;
        this.categories = categories;
        this.images = images;
    }

    @Transactional(readOnly = true)
    public PageResponse<ProductResponse> search(ProductSearchCriteria criteria, int page, int size) {
        Pageable pageable = PageRequest.of(Math.clamp(page, 0, MAX_PAGE), Math.clamp(size, 1, MAX_PAGE_SIZE),
                Sort.by("name", "id").ascending());
        return PageResponse.from(products.findAll(ProductSpecifications.from(criteria), pageable)
                .map(ProductResponse::from));
    }

    @Transactional(readOnly = true)
    public ProductResponse get(Long id) {
        return ProductResponse.from(findProduct(id));
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> categories() {
        return categories.findAll(Sort.by("name")).stream().map(CategoryResponse::from).toList();
    }

    @Transactional
    public ProductResponse create(ProductRequest request) {
        Category category = findCategory(request.categoryId());
        Product product = switch (request.type()) {
            case PHYSICAL -> new PhysicalProduct(request.name().trim(), request.description(), request.price(),
                    request.stock(), category, request.weightKg());
            case DIGITAL -> new DigitalProduct(request.name().trim(), request.description(), request.price(),
                    request.stock(), category, request.licenseType().trim());
        };
        return ProductResponse.from(products.save(product));
    }

    @Transactional
    public ProductResponse update(Long id, ProductRequest request) {
        Product product = findProduct(id);
        if (product.getType() != request.type()) {
            throw new IllegalArgumentException("A product's type can't be changed");
        }
        if (request.version() != null && request.version() != product.getVersion()) {
            throw new ConflictException("STALE_PRODUCT",
                    "The product changed since you read it. Load it again before saving.");
        }
        Category category = findCategory(request.categoryId());
        product.update(request.name().trim(), request.description(), request.price(), request.stock(), category);
        if (product instanceof PhysicalProduct physical) {
            physical.setWeightKg(request.weightKg());
        } else if (product instanceof DigitalProduct digital) {
            digital.setLicenseType(request.licenseType().trim());
        }
        products.flush(); // so the response carries the new version
        return ProductResponse.from(product);
    }

    @Transactional
    public void delete(Long id) {
        Product product = findProduct(id);
        products.delete(product);
        products.flush(); // surfaces a foreign-key error here if the product is part of an order
        if (product.getImageUrl() != null) {
            try {
                images.delete(id);
            } catch (RuntimeException e) {
                log.warn("The photo of deleted product {} was left in storage", id, e);
            }
        }
    }

    private Product findProduct(Long id) {
        return products.findWithCategoryById(id).orElseThrow(() -> new NotFoundException("Product", id));
    }

    private Category findCategory(Long id) {
        return categories.findById(id).orElseThrow(() -> new NotFoundException("Category", id));
    }
}
