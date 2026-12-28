package com.luiszapata.shop.product;

import com.luiszapata.shop.product.dto.ProductRequest;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;

class ValidProductDetailsTest {

    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();

    private java.util.List<String> invalidFields(ProductType type, BigDecimal weight, String license) {
        ProductRequest request = new ProductRequest(type, "Name", "", BigDecimal.ONE, 1, 1L, weight, license, null);
        return validator.validate(request).stream().map(v -> v.getPropertyPath().toString()).toList();
    }

    @Test
    void eachTypeNeedsItsOwnDetail() {
        assertThat(invalidFields(ProductType.PHYSICAL, null, null)).containsExactly("weightKg");
        assertThat(invalidFields(ProductType.DIGITAL, null, null)).containsExactly("licenseType");
        assertThat(invalidFields(ProductType.DIGITAL, null, " ")).containsExactly("licenseType");
        assertThat(invalidFields(ProductType.PHYSICAL, BigDecimal.ONE, null)).isEmpty();
        assertThat(invalidFields(ProductType.DIGITAL, null, "Single user")).isEmpty();
    }

    @Test
    void aMissingTypeIsReportedOnlyOnce() {
        assertThat(invalidFields(null, null, null)).containsExactly("type");
    }
}
