package com.chuwa.order_service.service;

import com.chuwa.order_service.client.ItemClient;
import com.chuwa.order_service.dto.CreateOrderRequest;
import com.chuwa.order_service.dto.ItemResponse;
import com.chuwa.order_service.dto.UpdateInventoryRequest;
import com.chuwa.order_service.dto.UpdateOrderRequest;
import com.chuwa.order_service.entity.Order;
import com.chuwa.order_service.enums.OrderStatus;
import com.chuwa.order_service.kafka.OrderEventProducer;
import com.chuwa.order_service.repository.OrderByAccountRepository;
import com.chuwa.order_service.repository.OrderRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private OrderByAccountRepository orderByAccountRepository;

    @Mock
    private ItemClient itemClient;

    @Mock
    private OrderEventProducer orderEventProducer;

    @InjectMocks
    private OrderService orderService;

    @Test
    void createOrderReservesInventorySavesOrderHistoryAndPublishesCreatedEvent() {
        CreateOrderRequest request = new CreateOrderRequest();
        request.setAccountId(10L);
        request.setItemId("item-1");
        request.setQuantity(2);

        when(itemClient.getItemById("item-1")).thenReturn(item("item-1", "Headset", "49.99", 5));
        when(orderRepository.save(any(Order.class))).thenAnswer(invocation -> invocation.getArgument(0));

        orderService.createOrder(request, 10L);

        ArgumentCaptor<UpdateInventoryRequest> inventoryCaptor = ArgumentCaptor.forClass(UpdateInventoryRequest.class);
        verify(itemClient).updateInventory(org.mockito.ArgumentMatchers.eq("item-1"), inventoryCaptor.capture());
        assertThat(inventoryCaptor.getValue().getInventory()).isEqualTo(3);

        ArgumentCaptor<Order> orderCaptor = ArgumentCaptor.forClass(Order.class);
        verify(orderRepository).save(orderCaptor.capture());
        Order savedOrder = orderCaptor.getValue();
        assertThat(savedOrder.getStatus()).isEqualTo(OrderStatus.CREATED);
        assertThat(savedOrder.getQuantity()).isEqualTo(2);
        assertThat(savedOrder.getTotalAmount()).isEqualByComparingTo("99.98");

        verify(orderByAccountRepository).save(any());
        verify(orderEventProducer).publishOrderCreatedEvent(savedOrder);
    }

    @Test
    void updateOrderAdjustsInventoryByQuantityDeltaAndRecalculatesTotal() {
        UUID orderId = UUID.randomUUID();
        Order order = order(orderId, OrderStatus.CREATED, 2);

        UpdateOrderRequest request = new UpdateOrderRequest();
        request.setQuantity(4);

        when(orderRepository.findById(orderId)).thenReturn(Optional.of(order));
        when(itemClient.getItemById("item-1")).thenReturn(item("item-1", "Headset", "49.99", 3));
        when(orderRepository.save(any(Order.class))).thenAnswer(invocation -> invocation.getArgument(0));

        orderService.updateOrder(orderId, request, 10L);

        ArgumentCaptor<UpdateInventoryRequest> inventoryCaptor = ArgumentCaptor.forClass(UpdateInventoryRequest.class);
        verify(itemClient).updateInventory(org.mockito.ArgumentMatchers.eq("item-1"), inventoryCaptor.capture());
        assertThat(inventoryCaptor.getValue().getInventory()).isEqualTo(1);
        assertThat(order.getQuantity()).isEqualTo(4);
        assertThat(order.getTotalAmount()).isEqualByComparingTo("199.96");
        verify(orderByAccountRepository).save(any());
    }

    @Test
    void markOrderAsRefundedRestoresInventoryAndUpdatesStatus() {
        UUID orderId = UUID.randomUUID();
        Order order = order(orderId, OrderStatus.PAID, 4);

        when(orderRepository.findById(orderId)).thenReturn(Optional.of(order));
        when(itemClient.getItemById("item-1")).thenReturn(item("item-1", "Headset", "49.99", 1));
        when(orderRepository.save(any(Order.class))).thenAnswer(invocation -> invocation.getArgument(0));

        orderService.markOrderAsRefunded(orderId);

        ArgumentCaptor<UpdateInventoryRequest> inventoryCaptor = ArgumentCaptor.forClass(UpdateInventoryRequest.class);
        verify(itemClient).updateInventory(org.mockito.ArgumentMatchers.eq("item-1"), inventoryCaptor.capture());
        assertThat(inventoryCaptor.getValue().getInventory()).isEqualTo(5);
        assertThat(order.getStatus()).isEqualTo(OrderStatus.REFUNDED);
        verify(orderByAccountRepository).save(any());
    }

    private ItemResponse item(String id, String name, String price, int inventory) {
        return new ItemResponse(id, name, new BigDecimal(price), null, "UPC", null, inventory);
    }

    private Order order(UUID id, OrderStatus status, int quantity) {
        Instant now = Instant.now();
        return Order.builder()
                .id(id)
                .accountId(10L)
                .itemId("item-1")
                .itemName("Headset")
                .quantity(quantity)
                .unitPrice(new BigDecimal("49.99"))
                .totalAmount(new BigDecimal("49.99").multiply(BigDecimal.valueOf(quantity)))
                .status(status)
                .createdAt(now)
                .updatedAt(now)
                .build();
    }
}
