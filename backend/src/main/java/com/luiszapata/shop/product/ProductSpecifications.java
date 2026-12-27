package com.luiszapata.shop.product;

import com.luiszapata.shop.product.dto.ProductSearchCriteria;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** One small specification per filter. Filters left empty are simply not added. */
public final class ProductSpecifications {

    private ProductSpecifications() {
    }

    public static Specification<Product> from(ProductSearchCriteria criteria) {
        List<Specification<Product>> specs = new ArrayList<>();
        if (criteria.name() != null && !criteria.name().isBlank()) {
            specs.add(nameContains(criteria.name()));
        }
        if (criteria.categoryId() != null) {
            specs.add(inCategory(criteria.categoryId()));
        }
        if (criteria.minPrice() != null) {
            specs.add(priceAtLeast(criteria.minPrice()));
        }
        if (criteria.maxPrice() != null) {
            specs.add(priceAtMost(criteria.maxPrice()));
        }
        return specs.isEmpty() ? Specification.unrestricted() : Specification.allOf(specs);
    }

    static Specification<Product> nameContains(String name) {
        String pattern = "%" + escapeLike(name.trim().toLowerCase(Locale.ROOT)) + "%";
        return (root, query, cb) -> cb.like(cb.lower(root.get("name")), pattern, '\\');
    }

    static Specification<Product> inCategory(Long categoryId) {
        return (root, query, cb) -> cb.equal(root.get("category").get("id"), categoryId);
    }

    static Specification<Product> priceAtLeast(BigDecimal min) {
        return (root, query, cb) -> cb.greaterThanOrEqualTo(root.get("price"), min);
    }

    static Specification<Product> priceAtMost(BigDecimal max) {
        return (root, query, cb) -> cb.lessThanOrEqualTo(root.get("price"), max);
    }

    private static String escapeLike(String value) {
        return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}
