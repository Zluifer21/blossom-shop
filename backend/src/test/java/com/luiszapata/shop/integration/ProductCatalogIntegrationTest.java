package com.luiszapata.shop.integration;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.lessThanOrEqualTo;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Search filters with real SQL (Specifications), and admin CRUD with the seeded admin. */
class ProductCatalogIntegrationTest extends AbstractIntegrationTest {

    @Autowired
    MockMvc mvc;

    private String adminToken;

    @BeforeEach
    void loginAsAdmin() throws Exception {
        MvcResult result = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"admin@shop.dev","password":"Admin123!"}
                                """))
                .andExpect(status().isOk())
                .andReturn();
        adminToken = "Bearer " + JsonHelper.read(result, "$.token");
    }

    private Integer categoryId(String name) throws Exception {
        MvcResult result = mvc.perform(get("/api/categories")).andReturn();
        List<Integer> ids = JsonHelper.read(result, "$[?(@.name == '" + name + "')].id");
        return ids.getFirst();
    }

    @Test
    void search_byNameIsCaseInsensitive() throws Exception {
        mvc.perform(get("/api/products").param("name", "CLEAN code"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[*].name", hasItem("Clean Code")))
                .andExpect(jsonPath("$.content[*].name", hasItem("Clean Code (eBook)")));
    }

    @Test
    void search_byCategoryAndPriceRange() throws Exception {
        Integer software = categoryId("Software");

        mvc.perform(get("/api/products").param("categoryId", software.toString()).param("maxPrice", "80"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[*].category.name", everyItem(org.hamcrest.Matchers.is("Software"))))
                .andExpect(jsonPath("$.content[*].price", everyItem(lessThanOrEqualTo(80.0))))
                .andExpect(jsonPath("$.content[*].name", hasItem("Photo Editor Pro")));
    }

    @Test
    void search_treatsLikeWildcardsAsText() throws Exception {
        mvc.perform(get("/api/products").param("name", "%"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));
    }

    @Test
    void search_paginates() throws Exception {
        MvcResult result = mvc.perform(get("/api/products").param("size", "5").param("page", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page").value(1))
                .andExpect(jsonPath("$.size").value(5))
                .andReturn();
        List<Object> content = JsonHelper.read(result, "$.content");
        assertThat(content).hasSizeLessThanOrEqualTo(5);
    }

    @Test
    void adminCanCreateUpdateAndDeleteAProduct() throws Exception {
        Integer home = categoryId("Home");
        MvcResult created = mvc.perform(post("/api/products").header("Authorization", adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"type":"PHYSICAL","name":"Plant Pot","price":15.00,"stock":4,"categoryId":%d,"weightKg":0.8}
                                """.formatted(home)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.type").value("PHYSICAL"))
                .andReturn();
        Integer id = JsonHelper.read(created, "$.id");

        mvc.perform(put("/api/products/" + id).header("Authorization", adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"type":"PHYSICAL","name":"Big Plant Pot","price":18.50,"stock":3,"categoryId":%d,"weightKg":1.2}
                                """.formatted(home)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Big Plant Pot"))
                .andExpect(jsonPath("$.weightKg").value(1.2));

        mvc.perform(delete("/api/products/" + id).header("Authorization", adminToken))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/products/" + id))
                .andExpect(status().isNotFound());
    }

    @Test
    void deletingAProductThatIsInAnOrder_returns409() throws Exception {
        Integer software = categoryId("Software");
        MvcResult created = mvc.perform(post("/api/products").header("Authorization", adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"type":"DIGITAL","name":"Font Pack","price":9.00,"stock":10,"categoryId":%d,"licenseType":"PERSONAL"}
                                """.formatted(software)))
                .andExpect(status().isCreated())
                .andReturn();
        Integer id = JsonHelper.read(created, "$.id");

        mvc.perform(post("/api/orders").header("Authorization", adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"items":[{"productId":%d,"quantity":1}]}
                                """.formatted(id)))
                .andExpect(status().isCreated());

        mvc.perform(delete("/api/products/" + id).header("Authorization", adminToken))
                .andExpect(status().isConflict());
    }

    @Test
    void regularUserCantCreateProducts() throws Exception {
        MvcResult login = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"user@shop.dev","password":"User1234!"}
                                """))
                .andExpect(status().isOk())
                .andReturn();
        String userToken = "Bearer " + JsonHelper.read(login, "$.token");

        mvc.perform(post("/api/products").header("Authorization", userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"type":"DIGITAL","name":"Nope","price":1,"stock":1,"categoryId":1,"licenseType":"X"}
                                """))
                .andExpect(status().isForbidden());
    }
}
