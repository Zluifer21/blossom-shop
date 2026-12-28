package com.luiszapata.shop.product.dto;

import com.luiszapata.shop.product.DigitalProduct;
import com.luiszapata.shop.product.PhysicalProduct;
import com.luiszapata.shop.product.Product;
import com.luiszapata.shop.product.ProductType;

import java.math.BigDecimal;

public record ProductResponse(
        Long id,
        ProductType type,
        String name,
        String description,
        BigDecimal price,
        int stock,
        CategoryResponse category,
        BigDecimal weightKg,
        String licenseType,
        long version,
        String imageUrl) {

    public ProductResponse(Long id, ProductType type, String name, String description, BigDecimal price,
                           int stock, CategoryResponse category, BigDecimal weightKg, String licenseType) {
        this(id, type, name, description, price, stock, category, weightKg, licenseType, 0, null);
    }

    public static ProductResponse from(Product product) {
        BigDecimal weight = product instanceof PhysicalProduct physical ? physical.getWeightKg() : null;
        String license = product instanceof DigitalProduct digital ? digital.getLicenseType() : null;
        return new ProductResponse(
                product.getId(),
                product.getType(),
                product.getName(),
                product.getDescription(),
                product.getPrice(),
                product.getStock(),
                CategoryResponse.from(product.getCategory()),
                weight,
                license,
                product.getVersion(),
                product.getImageUrl());
    }
}
