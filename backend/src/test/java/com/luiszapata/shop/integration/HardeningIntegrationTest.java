package com.luiszapata.shop.integration;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.Executors;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class HardeningIntegrationTest extends AbstractIntegrationTest {

    @Autowired
    MockMvc mvc;

    private String login(String email, String password) throws Exception {
        MvcResult result = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"%s\",\"password\":\"%s\"}".formatted(email, password)))
                .andExpect(status().isOk())
                .andReturn();
        return "Bearer " + JsonHelper.read(result, "$.token");
    }

    private String admin() throws Exception {
        return login("admin@shop.dev", "Admin123!");
    }

    private static String product(String name, int stock, String extra) {
        return """
                {"type":"DIGITAL","name":"%s","price":5.00,"stock":%d,"categoryId":1,"licenseType":"PERSONAL"%s}
                """.formatted(name, stock, extra);
    }

    private Integer createProduct(String token, int stock) throws Exception {
        MvcResult result = mvc.perform(post("/api/products").header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(product("Item " + UUID.randomUUID(), stock, "")))
                .andExpect(status().isCreated())
                .andReturn();
        return JsonHelper.read(result, "$.id");
    }

    private int order(String token, Integer productId, String quantity) throws Exception {
        return mvc.perform(post("/api/orders").header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"items\":[{\"productId\":%d,\"quantity\":%s}]}".formatted(productId, quantity)))
                .andReturn().getResponse().getStatus();
    }

    @Test
    void concurrentOrders_allSucceedWhileThereIsStock_andNeverOversell() throws Exception {
        String token = admin();
        Integer id = createProduct(token, 15);
        List<Callable<Integer>> orders = IntStream.range(0, 20)
                .<Callable<Integer>>mapToObj(i -> () -> order(token, id, "1"))
                .toList();

        List<Integer> statuses;
        try (var pool = Executors.newFixedThreadPool(8)) {
            statuses = pool.invokeAll(orders).stream().map(future -> future.resultNow()).toList();
        }

        assertThat(statuses).filteredOn(code -> code == 201).hasSize(15);
        assertThat(statuses).filteredOn(code -> code == 409).hasSize(5);
        mvc.perform(get("/api/products/" + id)).andExpect(jsonPath("$.stock").value(0));
    }

    @Test
    void renamingAProduct_keepsTheNameInPastOrders_andStaleUpdatesAreRejected() throws Exception {
        String token = admin();
        Integer id = createProduct(token, 10);
        MvcResult before = mvc.perform(get("/api/products/" + id)).andReturn();
        String originalName = JsonHelper.read(before, "$.name");
        assertThat(order(token, id, "1")).isEqualTo(201);

        // The order changed the stock, so an edit based on the earlier read must not overwrite it.
        mvc.perform(put("/api/products/" + id).header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON).content(product("Stale", 10, ",\"version\":0")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("STALE_PRODUCT"));
        mvc.perform(put("/api/products/" + id).header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON).content(product("Renamed", 9, ",\"version\":1")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(2));

        mvc.perform(get("/api/orders/me").header("Authorization", token))
                .andExpect(jsonPath("$[0].items[0].productName").value(originalName));
    }

    @Test
    void invalidQuantities_areRejected() throws Exception {
        String token = admin();
        Integer id = createProduct(token, 500);

        assertThat(order(token, id, "1.9")).isEqualTo(400);
        mvc.perform(post("/api/orders").header("Authorization", token).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"items\":[{\"productId\":%d,\"quantity\":100},{\"productId\":%d,\"quantity\":1}]}"
                                .formatted(id, id)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void publicCatalogIgnoresABadToken_andSecurityErrorsAreProblemDetails() throws Exception {
        mvc.perform(get("/api/products").header("Authorization", "Bearer nonsense"))
                .andExpect(status().isOk());
        mvc.perform(get("/api/orders/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(header().exists("WWW-Authenticate"))
                .andExpect(jsonPath("$.title").value("Unauthorized"));
        mvc.perform(post("/api/products").header("Authorization", login("user@shop.dev", "User1234!"))
                        .contentType(MediaType.APPLICATION_JSON).content(product("Nope", 1, "")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.title").value("Forbidden"));
    }

    @Test
    void repeatedWrongPasswords_areBlocked() throws Exception {
        String body = "{\"email\":\"brute-%s@test.dev\",\"password\":\"wrongpass\"}".formatted(UUID.randomUUID());
        for (int i = 0; i < 5; i++) {
            mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(body))
                    .andExpect(status().isUnauthorized());
        }
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"));
    }

    @Test
    void hugePageAndOverlongPassword_areHandled() throws Exception {
        mvc.perform(get("/api/products").param("page", "2147483647").param("size", "50"))
                .andExpect(status().isOk());
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"long@test.dev\",\"password\":\"%s\",\"fullName\":\"L\"}"
                                .formatted("ñ".repeat(60))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.password").exists());
    }

    @Test
    void repeatingAnOrderWithTheSameKey_createsItOnce_evenInParallel() throws Exception {
        String token = admin();
        Integer id = createProduct(token, 10);
        String key = UUID.randomUUID().toString();
        String body = "{\"items\":[{\"productId\":%d,\"quantity\":2}]}".formatted(id);
        Callable<MvcResult> send = () -> mvc.perform(post("/api/orders").header("Authorization", token)
                .header("Idempotency-Key", key).contentType(MediaType.APPLICATION_JSON).content(body)).andReturn();

        List<MvcResult> results;
        try (var pool = Executors.newFixedThreadPool(6)) {
            results = pool.invokeAll(java.util.Collections.nCopies(6, send)).stream()
                    .map(future -> future.resultNow()).toList();
        }

        List<Integer> orderIds = new java.util.ArrayList<>();
        for (MvcResult result : results) {
            assertThat(result.getResponse().getStatus()).isEqualTo(201);
            orderIds.add(JsonHelper.read(result, "$.id"));
        }
        assertThat(orderIds).hasSize(6).containsOnly(orderIds.getFirst());
        mvc.perform(get("/api/products/" + id)).andExpect(jsonPath("$.stock").value(8));

        mvc.perform(post("/api/orders").header("Authorization", token).header("Idempotency-Key", key)
                        .contentType(MediaType.APPLICATION_JSON).content(body.replace(":2}", ":3}")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("IDEMPOTENCY_KEY_REUSED"));
    }
}
