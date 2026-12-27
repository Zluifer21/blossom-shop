package com.luiszapata.shop.product.dto;

import com.luiszapata.shop.product.Category;

public record CategoryResponse(Long id, String name) {

    public static CategoryResponse from(Category category) {
        return new CategoryResponse(category.getId(), category.getName());
    }
}
