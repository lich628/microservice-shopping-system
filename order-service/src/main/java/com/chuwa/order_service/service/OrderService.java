package com.chuwa.order_service.service;

import com.chuwa.order_service.dto.CreateOrderRequest;
import com.chuwa.order_service.dto.OrderResponse;
import com.chuwa.order_service.dto.UpdateOrderRequest;
import com.chuwa.order_service.entity.Order;
import com.chuwa.order_service.enums.OrderStatus;
import com.chuwa.order_service.exception.ApiException;
import com.chuwa.order_service.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class OrderService {

    private final OrderRepository orderRepository;

    public OrderResponse createOrder(CreateOrderRequest request) {
        Instant now = Instant.now();
        BigDecimal totalAmount = request.getUnitPrice()
                .multiply(BigDecimal.valueOf(request.getQuantity()));

        Order order = Order.builder()
                .id(UUID.randomUUID())
                .accountId(request.getAccountId())
                .itemId(request.getItemId())
                .itemName(request.getItemName())
                .quantity(request.getQuantity())
                .unitPrice(request.getUnitPrice())
                .totalAmount(totalAmount)
                .status(OrderStatus.CREATED)
                .createdAt(now)
                .updatedAt(now)
                .build();

        return mapToResponse(orderRepository.save(order));
    }

    public OrderResponse getOrderById(UUID id) {
        return mapToResponse(findOrderById(id));
    }

    public OrderResponse updateOrder(UUID id, UpdateOrderRequest request) {
        Order order = findOrderById(id);

        if (order.getStatus() != OrderStatus.CREATED) {
            throw new ApiException(
                    "Only orders with CREATED status can be updated",
                    HttpStatus.BAD_REQUEST
            );
        }

        order.setQuantity(request.getQuantity());
        order.setTotalAmount(
                order.getUnitPrice().multiply(BigDecimal.valueOf(request.getQuantity()))
        );
        order.setUpdatedAt(Instant.now());

        return mapToResponse(orderRepository.save(order));
    }

    public OrderResponse cancelOrder(UUID id) {
        Order order = findOrderById(id);

        if (order.getStatus() == OrderStatus.PAID || order.getStatus() == OrderStatus.COMPLETED) {
            throw new ApiException(
                    "PAID or COMPLETED orders cannot be cancelled",
                    HttpStatus.BAD_REQUEST
            );
        }

        order.setStatus(OrderStatus.CANCELLED);
        order.setUpdatedAt(Instant.now());

        return mapToResponse(orderRepository.save(order));
    }

    private Order findOrderById(UUID id) {
        return orderRepository.findById(id)
                .orElseThrow(() -> new ApiException("Order not found", HttpStatus.NOT_FOUND));
    }

    private OrderResponse mapToResponse(Order order) {
        return OrderResponse.builder()
                .id(order.getId())
                .accountId(order.getAccountId())
                .itemId(order.getItemId())
                .itemName(order.getItemName())
                .quantity(order.getQuantity())
                .unitPrice(order.getUnitPrice())
                .totalAmount(order.getTotalAmount())
                .status(order.getStatus())
                .createdAt(order.getCreatedAt())
                .updatedAt(order.getUpdatedAt())
                .build();
    }
}
