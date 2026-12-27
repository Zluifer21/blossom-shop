package com.luiszapata.shop.integration;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.UUID;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The flow the case asks to demo: register, log in, search, order, read history. */
class ShopFlowIntegrationTest extends AbstractIntegrationTest {

    @Autowired
    MockMvc mvc;

    private String register(String email) throws Exception {
        MvcResult result = mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","password":"secret123","fullName":"Test User"}
                                """.formatted(email)))
                .andExpect(status().isCreated())
                .andReturn();
        return JsonHelper.read(result, "$.token");
    }

    private Integer productIdByName(String name) throws Exception {
        MvcResult result = mvc.perform(get("/api/products").param("name", name))
                .andExpect(status().isOk())
                .andReturn();
        return JsonHelper.read(result, "$.content[0].id");
    }

    @Test
    void registerLoginSearchOrderAndReadHistory() throws Exception {
        String email = "flow-" + UUID.randomUUID() + "@test.dev";
        register(email);

        MvcResult login = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","password":"secret123"}
                                """.formatted(email.toUpperCase())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.role").value("USER"))
                .andReturn();
        String token = JsonHelper.read(login, "$.token");

        Integer mug = productIdByName("Ceramic Coffee Mug");
        Integer ebook = productIdByName("Clean Code (eBook)");

        MvcResult order = mvc.perform(post("/api/orders").header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"items":[{"productId":%d,"quantity":2},{"productId":%d,"quantity":1}]}
                                """.formatted(mug, ebook)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.total").value(44.99))
                .andExpect(jsonPath("$.items", hasSize(2)))
                .andReturn();
        Integer orderId = JsonHelper.read(order, "$.id");

        mvc.perform(get("/api/orders/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].id").value(orderId))
                .andExpect(jsonPath("$[0].items[0].productName").value("Ceramic Coffee Mug"));

        // Another user can't see it, and gets 404 rather than 403.
        String otherToken = register("other-" + UUID.randomUUID() + "@test.dev");
        mvc.perform(get("/api/orders/" + orderId).header("Authorization", "Bearer " + otherToken))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/orders/me").header("Authorization", "Bearer " + otherToken))
                .andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void orderingMoreThanTheStock_returns409AndKeepsStock() throws Exception {
        String token = register("stock-" + UUID.randomUUID() + "@test.dev");
        Integer monitor = productIdByName("27\" Monitor");

        mvc.perform(post("/api/orders").header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"items":[{"productId":%d,"quantity":100}]}
                                """.formatted(monitor)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INSUFFICIENT_STOCK"));

        mvc.perform(get("/api/products/" + monitor))
                .andExpect(jsonPath("$.stock").value(10));
    }

    @Test
    void registeringTheSameEmailTwice_returns409() throws Exception {
        String email = "dup-" + UUID.randomUUID() + "@test.dev";
        register(email);

        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","password":"secret123","fullName":"Again"}
                                """.formatted(email)))
                .andExpect(status().isConflict());
    }

    @Test
    void forgedToken_isRejected() throws Exception {
        mvc.perform(get("/api/orders/me").header("Authorization",
                        "Bearer eyJhbGciOiJub25lIn0.eyJzdWIiOiIxIiwicm9sZXMiOlsiQURNSU4iXX0."))
                .andExpect(status().isUnauthorized());
    }
}
