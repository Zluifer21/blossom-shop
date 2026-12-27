package com.luiszapata.shop.order;

import com.luiszapata.shop.TestData;
import com.luiszapata.shop.common.ConflictException;
import com.luiszapata.shop.common.NotFoundException;
import com.luiszapata.shop.order.dto.CreateOrderRequest;
import com.luiszapata.shop.order.dto.OrderResponse;
import com.luiszapata.shop.product.PhysicalProduct;
import com.luiszapata.shop.product.DigitalProduct;
import com.luiszapata.shop.product.ProductRepository;
import com.luiszapata.shop.user.Role;
import com.luiszapata.shop.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock
    OrderRepository orders;
    @Mock
    ProductRepository products;
    @Mock
    UserRepository users;
    @InjectMocks
    OrderService orderService;

    private static CreateOrderRequest request(CreateOrderRequest.Item... items) {
        return new CreateOrderRequest(List.of(items));
    }

    @Test
    void create_computesTotalFromDatabasePricesAndDecreasesStock() {
        PhysicalProduct monitor = TestData.physical(1, "Monitor", "299.00", 10);
        DigitalProduct ebook = TestData.digital(2, "eBook", "19.99", 100);
        when(users.findById(7L)).thenReturn(Optional.of(TestData.user(7, Role.USER)));
        when(products.findAllForUpdate(any())).thenReturn(List.of(monitor, ebook));
        when(orders.save(any(Order.class))).thenAnswer(invocation -> invocation.getArgument(0));

        OrderResponse response = orderService.create(7L, request(
                new CreateOrderRequest.Item(1L, 2),
                new CreateOrderRequest.Item(2L, 1)), null);

        assertThat(response.total()).isEqualByComparingTo("617.99");
        assertThat(response.status()).isEqualTo(OrderStatus.CREATED);
        assertThat(response.items()).extracting("productName").containsExactly("Monitor", "eBook");
        assertThat(response.items().getFirst().subtotal()).isEqualByComparingTo("598.00");
        assertThat(monitor.getStock()).isEqualTo(8);
        assertThat(ebook.getStock()).isEqualTo(99);
    }

    @Test
    void create_mergesRepeatedProductIntoOneLine() {
        PhysicalProduct mug = TestData.physical(3, "Mug", "12.50", 10);
        when(users.findById(7L)).thenReturn(Optional.of(TestData.user(7, Role.USER)));
        when(products.findAllForUpdate(any())).thenReturn(List.of(mug));
        when(orders.save(any(Order.class))).thenAnswer(invocation -> invocation.getArgument(0));

        OrderResponse response = orderService.create(7L, request(
                new CreateOrderRequest.Item(3L, 1),
                new CreateOrderRequest.Item(3L, 2)), null);

        assertThat(response.items()).hasSize(1);
        assertThat(response.items().getFirst().quantity()).isEqualTo(3);
        assertThat(response.total()).isEqualByComparingTo("37.50");
    }

    @Test
    void create_whenStockIsInsufficient_throwsConflictAndSavesNothing() {
        PhysicalProduct monitor = TestData.physical(1, "Monitor", "299.00", 1);
        when(users.findById(7L)).thenReturn(Optional.of(TestData.user(7, Role.USER)));
        when(products.findAllForUpdate(any())).thenReturn(List.of(monitor));

        assertThatThrownBy(() -> orderService.create(7L, request(new CreateOrderRequest.Item(1L, 2)), null))
                .isInstanceOf(ConflictException.class)
                .extracting("code").isEqualTo("INSUFFICIENT_STOCK");
        verify(orders, never()).save(any());
    }

    @Test
    void create_withUnknownProduct_throwsNotFound() {
        when(users.findById(7L)).thenReturn(Optional.of(TestData.user(7, Role.USER)));
        when(products.findAllForUpdate(any())).thenReturn(List.of());

        assertThatThrownBy(() -> orderService.create(7L, request(new CreateOrderRequest.Item(42L, 1)), null))
                .isInstanceOf(NotFoundException.class)
                .hasMessage("Product 42 was not found");
    }

    @Test
    void create_forUnknownUser_throwsNotFound() {
        when(users.findById(7L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> orderService.create(7L, request(new CreateOrderRequest.Item(1L, 1)), null))
                .isInstanceOf(NotFoundException.class);
    }

    @Test
    void history_returnsOrdersOfTheUser() {
        Order order = new Order(TestData.user(7, Role.USER));
        order.addItem(TestData.physical(1, "Monitor", "299.00", 10), 1);
        when(orders.findByUserIdOrderByCreatedAtDescIdDesc(7L)).thenReturn(List.of(order));

        List<OrderResponse> history = orderService.history(7L);

        assertThat(history).hasSize(1);
        assertThat(history.getFirst().total()).isEqualByComparingTo("299.00");
    }

    @Test
    void get_ordersOfAnotherUser_isNotFound() {
        when(orders.findByIdAndUserId(5L, 7L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> orderService.get(7L, 5L))
                .isInstanceOf(NotFoundException.class)
                .hasMessage("Order 5 was not found");
    }

    @Test
    void get_ownOrder_isReturned() {
        Order order = new Order(TestData.user(7, Role.USER));
        when(orders.findByIdAndUserId(5L, 7L)).thenReturn(Optional.of(order));

        assertThat(orderService.get(7L, 5L).items()).isEmpty();
    }
}
