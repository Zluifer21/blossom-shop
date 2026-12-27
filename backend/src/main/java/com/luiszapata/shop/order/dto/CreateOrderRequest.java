package com.luiszapata.shop.order.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.util.List;

public record CreateOrderRequest(@NotEmpty @Size(max = 50) List<@Valid @NotNull Item> items) {

    public static final int MAX_QUANTITY = 100;

    public record Item(@NotNull Long productId, @NotNull @Positive @Max(MAX_QUANTITY) Integer quantity) {
    }
}
