package com.luiszapata.shop.order;

import com.luiszapata.shop.common.ConflictException;
import com.luiszapata.shop.common.NotFoundException;
import com.luiszapata.shop.config.JwtConfig;
import com.luiszapata.shop.config.SecurityConfig;
import com.luiszapata.shop.order.dto.CreateOrderRequest;
import com.luiszapata.shop.order.dto.OrderItemResponse;
import com.luiszapata.shop.order.dto.OrderResponse;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(OrderController.class)
@Import({SecurityConfig.class, JwtConfig.class})
class OrderControllerTest {

    @Autowired
    MockMvc mvc;

    @MockitoBean
    OrderService orderService;

    private static final OrderResponse ORDER = new OrderResponse(3L, OrderStatus.CREATED, new BigDecimal("617.99"),
            Instant.parse("2026-12-26T15:00:00Z"),
            List.of(new OrderItemResponse(1L, "Monitor", 2, new BigDecimal("299.00"), new BigDecimal("598.00"))));

    private static RequestPostProcessor userWithId(String id) {
        return jwt().jwt(token -> token.subject(id)).authorities(new SimpleGrantedAuthority("ROLE_USER"));
    }

    @Test
    void create_usesTheUserIdFromTheToken() throws Exception {
        when(orderService.create(eq(7L), any(), any())).thenReturn(ORDER);

        mvc.perform(post("/api/orders").with(userWithId("7")).contentType(MediaType.APPLICATION_JSON).content("""
                        {"items":[{"productId":1,"quantity":2}]}
                        """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.total").value(617.99))
                .andExpect(jsonPath("$.items[0].productName").value("Monitor"));

        verify(orderService).create(7L, new CreateOrderRequest(List.of(new CreateOrderRequest.Item(1L, 2))), null);
    }

    @Test
    void create_withoutToken_returns401() throws Exception {
        mvc.perform(post("/api/orders").contentType(MediaType.APPLICATION_JSON).content("""
                        {"items":[{"productId":1,"quantity":2}]}
                        """))
                .andExpect(status().isUnauthorized());
        verifyNoInteractions(orderService);
    }

    @Test
    void create_withNoItems_returns400() throws Exception {
        mvc.perform(post("/api/orders").with(userWithId("7")).contentType(MediaType.APPLICATION_JSON).content("""
                        {"items":[]}
                        """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.items").exists());
    }

    @Test
    void create_withZeroQuantity_returns400() throws Exception {
        mvc.perform(post("/api/orders").with(userWithId("7")).contentType(MediaType.APPLICATION_JSON).content("""
                        {"items":[{"productId":1,"quantity":0}]}
                        """))
                .andExpect(status().isBadRequest());
    }

    @Test
    void create_withoutStock_returns409() throws Exception {
        when(orderService.create(eq(7L), any(), any()))
                .thenThrow(new ConflictException("INSUFFICIENT_STOCK", "Not enough stock for 'Monitor'"));

        mvc.perform(post("/api/orders").with(userWithId("7")).contentType(MediaType.APPLICATION_JSON).content("""
                        {"items":[{"productId":1,"quantity":20}]}
                        """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INSUFFICIENT_STOCK"));
    }

    @Test
    void history_returnsOrdersOfTheLoggedInUser() throws Exception {
        when(orderService.history(7L)).thenReturn(List.of(ORDER));

        mvc.perform(get("/api/orders/me").with(userWithId("7")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(3));
    }

    @Test
    void history_withoutToken_returns401() throws Exception {
        mvc.perform(get("/api/orders/me")).andExpect(status().isUnauthorized());
    }

    @Test
    void get_orderOfAnotherUser_returns404() throws Exception {
        when(orderService.get(8L, 3L)).thenThrow(new NotFoundException("Order", 3L));

        mvc.perform(get("/api/orders/3").with(userWithId("8")))
                .andExpect(status().isNotFound());
    }

    @Test
    void get_ownOrder_returns200() throws Exception {
        when(orderService.get(7L, 3L)).thenReturn(ORDER);

        mvc.perform(get("/api/orders/3").with(userWithId("7")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CREATED"));
    }
}
