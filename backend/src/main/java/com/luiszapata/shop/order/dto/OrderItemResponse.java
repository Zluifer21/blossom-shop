package com.luiszapata.shop.order.dto;

import com.luiszapata.shop.order.OrderItem;

import java.math.BigDecimal;

public record OrderItemResponse(Long productId, String productName, int quantity,
                                BigDecimal unitPrice, BigDecimal subtotal) {

    public static OrderItemResponse from(OrderItem item) {
        return new OrderItemResponse(item.getProduct().getId(), item.getProductName(),
                item.getQuantity(), item.getUnitPrice(), item.getSubtotal());
    }
}
