package com.luiszapata.shop.order;

import com.luiszapata.shop.common.ConflictException;
import com.luiszapata.shop.common.NotFoundException;
import com.luiszapata.shop.order.dto.CreateOrderRequest;
import com.luiszapata.shop.order.dto.OrderResponse;
import com.luiszapata.shop.product.Product;
import com.luiszapata.shop.product.ProductRepository;
import com.luiszapata.shop.user.User;
import com.luiszapata.shop.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class OrderService {

    private static final int MAX_KEY_LENGTH = 100;

    private final OrderRepository orders;
    private final ProductRepository products;
    private final UserRepository users;

    public OrderService(OrderRepository orders, ProductRepository products, UserRepository users) {
        this.orders = orders;
        this.products = products;
        this.users = users;
    }

    /**
     * Creates the order in one transaction: prices come from the database, stock is checked and
     * decreased, and the total is computed here. Nothing about price is taken from the client.
     * <p>
     * With an idempotency key, repeating a request returns the order it already created.
     */
    @Transactional
    public OrderResponse create(Long userId, CreateOrderRequest request, String idempotencyKey) {
        if (idempotencyKey != null && (idempotencyKey.isBlank() || idempotencyKey.length() > MAX_KEY_LENGTH)) {
            throw new IllegalArgumentException("Idempotency-Key must have 1 to " + MAX_KEY_LENGTH + " characters");
        }
        // With a key, the user's row is locked so two copies of a request can't both miss the earlier order.
        User user = (idempotencyKey == null ? users.findById(userId) : users.findByIdForUpdate(userId))
                .orElseThrow(() -> new NotFoundException("User", userId));

        // The same product twice in one request becomes one line with the quantities added up.
        Map<Long, Integer> quantities = request.items().stream().collect(Collectors.toMap(
                CreateOrderRequest.Item::productId, CreateOrderRequest.Item::quantity,
                Integer::sum, LinkedHashMap::new));

        if (quantities.values().stream().anyMatch(quantity -> quantity > CreateOrderRequest.MAX_QUANTITY)) {
            throw new IllegalArgumentException(
                    "Quantity per product can't be more than " + CreateOrderRequest.MAX_QUANTITY);
        }

        if (idempotencyKey != null) {
            Optional<Order> previous = orders.findByUserIdAndIdempotencyKey(userId, idempotencyKey);
            if (previous.isPresent()) {
                return replay(previous.get(), quantities);
            }
        }

        Map<Long, Product> found = products.findAllForUpdate(quantities.keySet()).stream()
                .collect(Collectors.toMap(Product::getId, Function.identity()));

        Order order = new Order(user, idempotencyKey);
        quantities.forEach((productId, quantity) -> {
            Product product = found.get(productId);
            if (product == null) {
                throw new NotFoundException("Product", productId);
            }
            product.decreaseStock(quantity);
            order.addItem(product, quantity);
        });
        return OrderResponse.from(orders.save(order));
    }

    private static OrderResponse replay(Order previous, Map<Long, Integer> quantities) {
        Map<Long, Integer> ordered = previous.getItems().stream()
                .collect(Collectors.toMap(item -> item.getProduct().getId(), OrderItem::getQuantity));
        if (!ordered.equals(quantities)) {
            throw new ConflictException("IDEMPOTENCY_KEY_REUSED",
                    "This Idempotency-Key was already used for a different order");
        }
        return OrderResponse.from(previous);
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> history(Long userId) {
        return orders.findByUserIdOrderByCreatedAtDescIdDesc(userId).stream().map(OrderResponse::from).toList();
    }

    /** Someone else's order answers 404, so order ids of other users can't be probed. */
    @Transactional(readOnly = true)
    public OrderResponse get(Long userId, Long orderId) {
        return orders.findByIdAndUserId(orderId, userId)
                .map(OrderResponse::from)
                .orElseThrow(() -> new NotFoundException("Order", orderId));
    }
}
