package com.luiszapata.shop.product.dto;

import java.math.BigDecimal;

public record ProductSearchCriteria(String name, Long categoryId, BigDecimal minPrice, BigDecimal maxPrice) {

    public ProductSearchCriteria {
        if (minPrice != null && maxPrice != null && minPrice.compareTo(maxPrice) > 0) {
            throw new IllegalArgumentException("minPrice can't be greater than maxPrice");
        }
    }
}
