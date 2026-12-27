package com.luiszapata.shop.order;

import com.luiszapata.shop.order.dto.CreateOrderRequest;
import com.luiszapata.shop.order.dto.OrderResponse;
import com.luiszapata.shop.security.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
@Tag(name = "Orders", description = "Orders of the logged-in user")
@SecurityRequirement(name = "bearerAuth")
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Create an order with one or more products")
    public OrderResponse create(@AuthenticationPrincipal Jwt jwt,
                                @RequestHeader(name = "Idempotency-Key", required = false) String idempotencyKey,
                                @Valid @RequestBody CreateOrderRequest request) {
        return orderService.create(CurrentUser.id(jwt), request, idempotencyKey);
    }

    @GetMapping("/me")
    @Operation(summary = "Order history of the logged-in user, newest first")
    public List<OrderResponse> history(@AuthenticationPrincipal Jwt jwt) {
        return orderService.history(CurrentUser.id(jwt));
    }

    @GetMapping("/{id}")
    @Operation(summary = "One order of the logged-in user")
    public OrderResponse get(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return orderService.get(CurrentUser.id(jwt), id);
    }
}
