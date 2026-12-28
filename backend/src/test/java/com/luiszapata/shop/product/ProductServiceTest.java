package com.luiszapata.shop.product;

import com.luiszapata.shop.TestData;
import com.luiszapata.shop.common.NotFoundException;
import com.luiszapata.shop.product.dto.CategoryResponse;
import com.luiszapata.shop.product.dto.PageResponse;
import com.luiszapata.shop.product.dto.ProductRequest;
import com.luiszapata.shop.product.dto.ProductResponse;
import com.luiszapata.shop.product.dto.ProductSearchCriteria;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProductServiceTest {

    @Mock
    ProductRepository products;
    @Mock
    CategoryRepository categories;
    @Mock
    ImageStorage images;
    @InjectMocks
    ProductService productService;

    @Test
    @SuppressWarnings("unchecked")
    void search_capsPageSizeAndMapsResults() {
        PhysicalProduct monitor = TestData.physical(1, "Monitor", "299.00", 10);
        when(products.findAll(any(Specification.class), any(Pageable.class)))
                .thenAnswer(invocation -> new PageImpl<>(List.of(monitor), invocation.getArgument(1), 1));

        PageResponse<ProductResponse> page = productService.search(
                new ProductSearchCriteria("mon", 1L, null, null), -3, 500);

        ArgumentCaptor<Pageable> pageable = ArgumentCaptor.forClass(Pageable.class);
        verify(products).findAll(any(Specification.class), pageable.capture());
        assertThat(pageable.getValue().getPageSize()).isEqualTo(ProductService.MAX_PAGE_SIZE);
        assertThat(pageable.getValue().getPageNumber()).isZero();
        assertThat(page.content()).extracting(ProductResponse::name).containsExactly("Monitor");
        assertThat(page.totalElements()).isEqualTo(1);
        assertThat(page.content().getFirst().weightKg()).isEqualByComparingTo("0.5");
        assertThat(page.content().getFirst().licenseType()).isNull();
    }

    @Test
    void get_whenMissing_throwsNotFound() {
        when(products.findWithCategoryById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> productService.get(99L))
                .isInstanceOf(NotFoundException.class)
                .hasMessage("Product 99 was not found");
    }

    @Test
    void get_returnsDigitalProductWithLicense() {
        when(products.findWithCategoryById(2L)).thenReturn(Optional.of(TestData.digital(2, "IDE", "199.00", 50)));

        ProductResponse response = productService.get(2L);

        assertThat(response.type()).isEqualTo(ProductType.DIGITAL);
        assertThat(response.licenseType()).isEqualTo("PERSONAL");
        assertThat(response.weightKg()).isNull();
        assertThat(response.category().name()).isEqualTo("Software");
    }

    @Test
    void categories_areSortedByName() {
        when(categories.findAll(Sort.by("name"))).thenReturn(List.of(TestData.category(2, "Books")));

        assertThat(productService.categories()).containsExactly(new CategoryResponse(2L, "Books"));
    }

    @Test
    void create_physicalProduct() {
        when(categories.findById(1L)).thenReturn(Optional.of(TestData.category(1, "Electronics")));
        when(products.save(any(Product.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ProductResponse response = productService.create(new ProductRequest(ProductType.PHYSICAL, " Lamp ", null,
                new BigDecimal("27.90"), 5, 1L, new BigDecimal("1.1"), null));

        assertThat(response.type()).isEqualTo(ProductType.PHYSICAL);
        assertThat(response.name()).isEqualTo("Lamp");
        assertThat(response.weightKg()).isEqualByComparingTo("1.1");
    }

    @Test
    void create_digitalProduct() {
        when(categories.findById(2L)).thenReturn(Optional.of(TestData.category(2, "Software")));
        when(products.save(any(Product.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ProductResponse response = productService.create(new ProductRequest(ProductType.DIGITAL, "Editor", "Pro",
                new BigDecimal("79.00"), 100, 2L, null, " PERPETUAL "));

        assertThat(response.type()).isEqualTo(ProductType.DIGITAL);
        assertThat(response.licenseType()).isEqualTo("PERPETUAL");
    }

    @Test
    void create_withUnknownCategory_throwsNotFound() {
        when(categories.findById(9L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> productService.create(new ProductRequest(ProductType.DIGITAL, "Editor", null,
                BigDecimal.ONE, 1, 9L, null, "PERPETUAL")))
                .isInstanceOf(NotFoundException.class)
                .hasMessage("Category 9 was not found");
    }

    @Test
    void update_changesFieldsOfPhysicalProduct() {
        PhysicalProduct lamp = TestData.physical(3, "Lamp", "20.00", 5);
        when(products.findWithCategoryById(3L)).thenReturn(Optional.of(lamp));
        when(categories.findById(4L)).thenReturn(Optional.of(TestData.category(4, "Home")));

        ProductResponse response = productService.update(3L, new ProductRequest(ProductType.PHYSICAL, "Desk Lamp",
                "LED", new BigDecimal("25.00"), 8, 4L, new BigDecimal("1.2"), null));

        assertThat(response.name()).isEqualTo("Desk Lamp");
        assertThat(response.price()).isEqualByComparingTo("25.00");
        assertThat(response.stock()).isEqualTo(8);
        assertThat(response.category().name()).isEqualTo("Home");
        assertThat(lamp.getWeightKg()).isEqualByComparingTo("1.2");
    }

    @Test
    void update_changesLicenseOfDigitalProduct() {
        DigitalProduct ide = TestData.digital(4, "IDE", "199.00", 50);
        when(products.findWithCategoryById(4L)).thenReturn(Optional.of(ide));
        when(categories.findById(2L)).thenReturn(Optional.of(TestData.category(2, "Software")));

        productService.update(4L, new ProductRequest(ProductType.DIGITAL, "IDE", null,
                new BigDecimal("199.00"), 50, 2L, null, "SUBSCRIPTION"));

        assertThat(ide.getLicenseType()).isEqualTo("SUBSCRIPTION");
    }

    @Test
    void update_cannotChangeProductType() {
        when(products.findWithCategoryById(3L)).thenReturn(Optional.of(TestData.physical(3, "Lamp", "20.00", 5)));

        assertThatThrownBy(() -> productService.update(3L, new ProductRequest(ProductType.DIGITAL, "Lamp", null,
                BigDecimal.ONE, 1, 1L, null, "PERSONAL")))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void delete_removesProductAndFlushes() {
        PhysicalProduct lamp = TestData.physical(3, "Lamp", "20.00", 5);
        when(products.findWithCategoryById(3L)).thenReturn(Optional.of(lamp));

        productService.delete(3L);

        verify(products).delete(lamp);
        verify(products).flush();
    }
}
