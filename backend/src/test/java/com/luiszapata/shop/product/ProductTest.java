package com.luiszapata.shop.product;

import com.luiszapata.shop.TestData;
import com.luiszapata.shop.common.ConflictException;
import com.luiszapata.shop.product.dto.ProductSearchCriteria;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ProductTest {

    @Test
    void decreaseStock_subtractsQuantity() {
        PhysicalProduct product = TestData.physical(1, "Mug", "12.50", 3);

        product.decreaseStock(3);

        assertThat(product.getStock()).isZero();
    }

    @Test
    void decreaseStock_whenNotEnough_throwsConflictAndKeepsStock() {
        PhysicalProduct product = TestData.physical(1, "Mug", "12.50", 2);

        assertThatThrownBy(() -> product.decreaseStock(3))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("Not enough stock for 'Mug'")
                .extracting("code").isEqualTo("INSUFFICIENT_STOCK");
        assertThat(product.getStock()).isEqualTo(2);
    }

    @Test
    void subclassesReportTheirType() {
        assertThat(TestData.physical(1, "Mug", "1", 1).getType()).isEqualTo(ProductType.PHYSICAL);
        assertThat(TestData.digital(2, "App", "1", 1).getType()).isEqualTo(ProductType.DIGITAL);
    }

    @Test
    void searchCriteria_rejectsMinAboveMax() {
        assertThatThrownBy(() -> new ProductSearchCriteria(null, null, new BigDecimal("50"), new BigDecimal("10")))
                .isInstanceOf(IllegalArgumentException.class);
        assertThat(new ProductSearchCriteria(null, null, BigDecimal.ONE, BigDecimal.ONE).minPrice()).isEqualTo(BigDecimal.ONE);
    }
}
