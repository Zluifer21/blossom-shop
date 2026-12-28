package com.luiszapata.shop.order.dto;

import com.luiszapata.shop.order.OrderItem;

import java.math.BigDecimal;

public record OrderItemResponse(Long productId, String productName, int quantity,
                                BigDecimal unitPrice, BigDecimal subtotal, String imageUrl) {

    public OrderItemResponse(Long productId, String productName, int quantity,
                             BigDecimal unitPrice, BigDecimal subtotal) {
        this(productId, productName, quantity, unitPrice, subtotal, null);
    }

    public static OrderItemResponse from(OrderItem item) {
        return new OrderItemResponse(item.getProduct().getId(), item.getProductName(),
                item.getQuantity(), item.getUnitPrice(), item.getSubtotal(),
                item.getProduct().getImageUrl());
    }
}
