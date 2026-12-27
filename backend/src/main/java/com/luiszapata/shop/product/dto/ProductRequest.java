package com.luiszapata.shop.product.dto;

import com.luiszapata.shop.product.ProductType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

@ValidProductDetails
public record ProductRequest(
        @NotNull ProductType type,
        @NotBlank @Size(max = 150) String name,
        @Size(max = 2000) String description,
        @NotNull @DecimalMin("0.00") @Digits(integer = 10, fraction = 2) BigDecimal price,
        @NotNull @PositiveOrZero Integer stock,
        @NotNull Long categoryId,
        @DecimalMin(value = "0.0", inclusive = false) @Digits(integer = 5, fraction = 3) BigDecimal weightKg,
        @Size(max = 40) String licenseType,
        // Optional on update: the version that was read, to reject overwriting newer changes (such as sales).
        Long version) {

    public ProductRequest(ProductType type, String name, String description, BigDecimal price, Integer stock,
                          Long categoryId, BigDecimal weightKg, String licenseType) {
        this(type, name, description, price, stock, categoryId, weightKg, licenseType, null);
    }
}
