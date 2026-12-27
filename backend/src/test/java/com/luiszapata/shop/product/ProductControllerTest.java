package com.luiszapata.shop.product;

import com.luiszapata.shop.common.NotFoundException;
import com.luiszapata.shop.config.JwtConfig;
import com.luiszapata.shop.config.SecurityConfig;
import com.luiszapata.shop.product.dto.CategoryResponse;
import com.luiszapata.shop.product.dto.PageResponse;
import com.luiszapata.shop.product.dto.ProductResponse;
import com.luiszapata.shop.product.dto.ProductSearchCriteria;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import java.math.BigDecimal;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest({ProductController.class, CategoryController.class})
@Import({SecurityConfig.class, JwtConfig.class})
class ProductControllerTest {

    @Autowired
    MockMvc mvc;

    @MockitoBean
    ProductService productService;

    private static final ProductResponse MONITOR = new ProductResponse(1L, ProductType.PHYSICAL, "Monitor", "QHD",
            new BigDecimal("299.00"), 10, new CategoryResponse(1L, "Electronics"), new BigDecimal("6.2"), null);

    private static final String VALID_BODY = """
            {"type":"PHYSICAL","name":"Monitor","price":299.00,"stock":10,"categoryId":1,"weightKg":6.2}
            """;

    private static RequestPostProcessor admin() {
        return jwt().jwt(token -> token.subject("1")).authorities(new SimpleGrantedAuthority("ROLE_ADMIN"));
    }

    private static RequestPostProcessor user() {
        return jwt().jwt(token -> token.subject("2")).authorities(new SimpleGrantedAuthority("ROLE_USER"));
    }

    @Test
    void search_isPublicAndPassesFilters() throws Exception {
        when(productService.search(any(), eq(0), eq(12)))
                .thenReturn(new PageResponse<>(List.of(MONITOR), 0, 12, 1, 1));

        mvc.perform(get("/api/products").param("name", "mon").param("categoryId", "1")
                        .param("minPrice", "100").param("maxPrice", "300"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].name").value("Monitor"))
                .andExpect(jsonPath("$.totalElements").value(1));

        verify(productService).search(new ProductSearchCriteria("mon", 1L, new BigDecimal("100"), new BigDecimal("300")), 0, 12);
    }

    @Test
    void search_withMinAboveMax_returns400() throws Exception {
        mvc.perform(get("/api/products").param("minPrice", "50").param("maxPrice", "10"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("minPrice can't be greater than maxPrice"));
    }

    @Test
    void get_returnsProduct() throws Exception {
        when(productService.get(1L)).thenReturn(MONITOR);

        mvc.perform(get("/api/products/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.type").value("PHYSICAL"))
                .andExpect(jsonPath("$.category.name").value("Electronics"));
    }

    @Test
    void get_whenMissing_returns404ProblemDetail() throws Exception {
        when(productService.get(99L)).thenThrow(new NotFoundException("Product", 99L));

        mvc.perform(get("/api/products/99"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.detail").value("Product 99 was not found"));
    }

    @Test
    void categories_arePublic() throws Exception {
        when(productService.categories()).thenReturn(List.of(new CategoryResponse(1L, "Electronics")));

        mvc.perform(get("/api/categories"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").value("Electronics"));
    }

    @Test
    void create_withoutToken_returns401() throws Exception {
        mvc.perform(post("/api/products").contentType(MediaType.APPLICATION_JSON).content(VALID_BODY))
                .andExpect(status().isUnauthorized());
        verifyNoInteractions(productService);
    }

    @Test
    void create_asUser_returns403() throws Exception {
        mvc.perform(post("/api/products").with(user()).contentType(MediaType.APPLICATION_JSON).content(VALID_BODY))
                .andExpect(status().isForbidden());
        verifyNoInteractions(productService);
    }

    @Test
    void create_asAdmin_returns201() throws Exception {
        when(productService.create(any())).thenReturn(MONITOR);

        mvc.perform(post("/api/products").with(admin()).contentType(MediaType.APPLICATION_JSON).content(VALID_BODY))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(1));
    }

    @Test
    void create_physicalWithoutWeight_returns400OnWeightField() throws Exception {
        mvc.perform(post("/api/products").with(admin()).contentType(MediaType.APPLICATION_JSON).content("""
                        {"type":"PHYSICAL","name":"Monitor","price":299.00,"stock":10,"categoryId":1}
                        """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.weightKg").value("is required for physical products"));
    }

    @Test
    void create_digitalWithoutLicense_returns400OnLicenseField() throws Exception {
        mvc.perform(post("/api/products").with(admin()).contentType(MediaType.APPLICATION_JSON).content("""
                        {"type":"DIGITAL","name":"App","price":10,"stock":10,"categoryId":1,"licenseType":" "}
                        """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.licenseType").value("is required for digital products"));
    }

    @Test
    void create_withNegativePrice_returns400() throws Exception {
        mvc.perform(post("/api/products").with(admin()).contentType(MediaType.APPLICATION_JSON).content("""
                        {"type":"PHYSICAL","name":"Monitor","price":-1,"stock":10,"categoryId":1,"weightKg":1}
                        """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.price").exists());
    }

    @Test
    void update_asAdmin_returns200() throws Exception {
        when(productService.update(eq(1L), any())).thenReturn(MONITOR);

        mvc.perform(put("/api/products/1").with(admin()).contentType(MediaType.APPLICATION_JSON).content(VALID_BODY))
                .andExpect(status().isOk());
    }

    @Test
    void update_changingType_returns400() throws Exception {
        when(productService.update(eq(1L), any())).thenThrow(new IllegalArgumentException("A product's type can't be changed"));

        mvc.perform(put("/api/products/1").with(admin()).contentType(MediaType.APPLICATION_JSON).content(VALID_BODY))
                .andExpect(status().isBadRequest());
    }

    @Test
    void delete_asAdmin_returns204() throws Exception {
        mvc.perform(delete("/api/products/1").with(admin()))
                .andExpect(status().isNoContent());
        verify(productService).delete(1L);
    }

    @Test
    void delete_productInAnOrder_returns409() throws Exception {
        doThrow(new DataIntegrityViolationException("fk")).when(productService).delete(1L);

        mvc.perform(delete("/api/products/1").with(admin()))
                .andExpect(status().isConflict());
    }

    @Test
    void unexpectedError_returns500WithoutDetails() throws Exception {
        when(productService.get(1L)).thenThrow(new IllegalStateException("database password is wrong"));

        mvc.perform(get("/api/products/1"))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.detail").value("Something went wrong on our side."));
    }
}
