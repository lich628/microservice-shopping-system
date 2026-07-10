package com.chuwa.order_service.service;

import com.chuwa.order_service.client.ItemClient;
import com.chuwa.order_service.dto.CreateOrderRequest;
import com.chuwa.order_service.dto.ItemResponse;
import com.chuwa.order_service.dto.OrderResponse;
import com.chuwa.order_service.dto.UpdateInventoryRequest;
import com.chuwa.order_service.dto.UpdateOrderRequest;
import com.chuwa.order_service.entity.Order;
import com.chuwa.order_service.entity.OrderByAccount;
import com.chuwa.order_service.entity.OrderByAccountKey;
import com.chuwa.order_service.enums.OrderStatus;
import com.chuwa.order_service.exception.ApiException;
import com.chuwa.order_service.kafka.OrderEventProducer;
import com.chuwa.order_service.repository.OrderByAccountRepository;
import com.chuwa.order_service.repository.OrderRepository;
import feign.FeignException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class OrderService {

    private final OrderRepository orderRepository;
    private final OrderByAccountRepository orderByAccountRepository;
    private final ItemClient itemClient;
    private final OrderEventProducer orderEventProducer;

    public OrderResponse createOrder(CreateOrderRequest request) {
        ItemResponse item = getItemById(request.getItemId());

        adjustItemInventory(item.getId(), -request.getQuantity());

        Instant now = Instant.now();
        BigDecimal totalAmount = calculateTotalAmount(item.getUnitPrice(), request.getQuantity());

        Order order = Order.builder()
                .id(UUID.randomUUID())
                .accountId(request.getAccountId())
                .itemId(request.getItemId())
                .itemName(item.getName())
                .quantity(request.getQuantity())
                .unitPrice(item.getUnitPrice())
                .totalAmount(totalAmount)
                .status(OrderStatus.CREATED)
                .createdAt(now)
                .updatedAt(now)
                .build();

        Order savedOrder = orderRepository.save(order);
        saveOrderByAccount(savedOrder);

        orderEventProducer.publishOrderCreatedEvent(savedOrder);

        return mapToResponse(savedOrder);
    }

    public OrderResponse createOrder(CreateOrderRequest request, Long authenticatedAccountId) {
        if (!request.getAccountId().equals(authenticatedAccountId)) {
            throw new ApiException("Order account does not match authenticated account", HttpStatus.FORBIDDEN);
        }

        return createOrder(request);
    }

    private ItemResponse getItemById(String itemId) {
        try {
            return itemClient.getItemById(itemId);
        } catch (FeignException.NotFound ex) {
            throw new ApiException("Item not found", HttpStatus.NOT_FOUND);
        } catch (FeignException ex) {
            throw new ApiException("Item service is unavailable", HttpStatus.SERVICE_UNAVAILABLE);
        }
    }

    private void updateItemInventory(String itemId, int newInventory) {
        try {
            itemClient.updateInventory(itemId, new UpdateInventoryRequest(newInventory));
        } catch (FeignException.NotFound ex) {
            throw new ApiException("Item not found", HttpStatus.NOT_FOUND);
        } catch (FeignException ex) {
            throw new ApiException("Item service is unavailable", HttpStatus.SERVICE_UNAVAILABLE);
        }
    }

    private void adjustItemInventory(String itemId, int quantityDelta) {
        ItemResponse item = getItemById(itemId);
        int currentInventory = item.getInventory();
        int newInventory = currentInventory + quantityDelta;

        if (newInventory < 0) {
            throw new ApiException("Insufficient inventory", HttpStatus.BAD_REQUEST);
        }

        updateItemInventory(itemId, newInventory);
    }

    private BigDecimal calculateTotalAmount(BigDecimal unitPrice, int quantity) {
        return unitPrice.multiply(BigDecimal.valueOf(quantity));
    }

    public OrderResponse getOrderById(UUID id) {
        return mapToResponse(findOrderById(id));
    }

    public OrderResponse getOrderById(UUID id, Long authenticatedAccountId) {
        Order order = findOwnedOrder(id, authenticatedAccountId);

        return mapToResponse(order);
    }

    public void markOrderAsPaid(UUID orderId) {
        orderRepository.findById(orderId).ifPresentOrElse(order -> {
            if (order.getStatus() == OrderStatus.CREATED) {
                order.setStatus(OrderStatus.PAID);
                order.setUpdatedAt(Instant.now());
                Order savedOrder = orderRepository.save(order);
                saveOrderByAccount(savedOrder);
                log.info("Order {} status updated from CREATED to PAID", orderId);
            } else if (order.getStatus() == OrderStatus.PAID) {
                log.info("Order {} is already PAID; duplicate payment event ignored", orderId);
            } else {
                log.warn(
                        "Order {} has status {}; payment event ignored",
                        orderId,
                        order.getStatus()
                );
            }
        }, () -> log.warn("Order {} not found; payment event ignored", orderId));
    }

    public void markOrderAsRefunded(UUID orderId) {
        orderRepository.findById(orderId).ifPresentOrElse(order -> {
            if (order.getStatus() == OrderStatus.PAID) {
                adjustItemInventory(order.getItemId(), order.getQuantity());
                order.setStatus(OrderStatus.REFUNDED);
                order.setUpdatedAt(Instant.now());
                Order savedOrder = orderRepository.save(order);
                saveOrderByAccount(savedOrder);
                log.info("Order {} status updated from PAID to REFUNDED", orderId);
            } else if (order.getStatus() == OrderStatus.REFUNDED) {
                log.info("Order {} is already REFUNDED; duplicate refund event ignored", orderId);
            } else {
                log.warn(
                        "Order {} has status {}; refund event ignored",
                        orderId,
                        order.getStatus()
                );
            }
        }, () -> log.warn("Order {} not found; refund event ignored", orderId));
    }

    public OrderResponse updateOrder(UUID id, UpdateOrderRequest request) {
        Order order = findOrderById(id);

        return updateOrder(order, request);
    }

    public List<OrderResponse> getOrdersByAccountId(Long accountId) {
        return orderByAccountRepository.findByKeyAccountId(accountId)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    public List<OrderResponse> getOrdersByAccountId(
            Long accountId,
            Long authenticatedAccountId
    ) {
        if (!accountId.equals(authenticatedAccountId)) {
            throw new ApiException("Forbidden", HttpStatus.FORBIDDEN);
        }

        return getOrdersByAccountId(accountId);
    }

    public OrderResponse updateOrder(UUID id, UpdateOrderRequest request, Long authenticatedAccountId) {
        Order order = findOwnedOrder(id, authenticatedAccountId);

        return updateOrder(order, request);
    }

    public OrderResponse cancelOrder(UUID id) {
        Order order = findOrderById(id);

        return cancelOrder(order);
    }

    public OrderResponse cancelOrder(UUID id, Long authenticatedAccountId) {
        Order order = findOwnedOrder(id, authenticatedAccountId);

        return cancelOrder(order);
    }

    private Order findOwnedOrder(UUID id, Long authenticatedAccountId) {
        Order order = findOrderById(id);

        if (!order.getAccountId().equals(authenticatedAccountId)) {
            throw new ApiException("Forbidden", HttpStatus.FORBIDDEN);
        }

        return order;
    }

    private OrderResponse updateOrder(Order order, UpdateOrderRequest request) {
        if (order.getStatus() != OrderStatus.CREATED) {
            throw new ApiException(
                    "Only orders with CREATED status can be updated",
                    HttpStatus.BAD_REQUEST
            );
        }

        int oldQuantity = order.getQuantity();
        int newQuantity = request.getQuantity();
        int quantityDelta = newQuantity - oldQuantity;

        if (quantityDelta != 0) {
            adjustItemInventory(order.getItemId(), -quantityDelta);
        }

        order.setQuantity(newQuantity);
        order.setTotalAmount(calculateTotalAmount(order.getUnitPrice(), newQuantity));
        order.setUpdatedAt(Instant.now());

        Order savedOrder = orderRepository.save(order);
        saveOrderByAccount(savedOrder);

        return mapToResponse(savedOrder);
    }

    private OrderResponse cancelOrder(Order order) {
        if (order.getStatus() == OrderStatus.CANCELLED) {
            return mapToResponse(order);
        }

        if (order.getStatus() == OrderStatus.PAID || order.getStatus() == OrderStatus.REFUNDED) {
            throw new ApiException(
                    "PAID or REFUNDED orders cannot be cancelled",
                    HttpStatus.BAD_REQUEST
            );
        }

        adjustItemInventory(order.getItemId(), order.getQuantity());

        order.setStatus(OrderStatus.CANCELLED);
        order.setUpdatedAt(Instant.now());

        Order cancelledOrder = orderRepository.save(order);
        saveOrderByAccount(cancelledOrder);
        orderEventProducer.publishOrderCancelledEvent(cancelledOrder);

        return mapToResponse(cancelledOrder);
    }

    private Order findOrderById(UUID id) {
        return orderRepository.findById(id)
                .orElseThrow(() -> new ApiException("Order not found", HttpStatus.NOT_FOUND));
    }

    private void saveOrderByAccount(Order order) {
        OrderByAccount orderByAccount = OrderByAccount.builder()
                .key(new OrderByAccountKey(
                        order.getAccountId(),
                        order.getCreatedAt(),
                        order.getId()
                ))
                .itemId(order.getItemId())
                .itemName(order.getItemName())
                .quantity(order.getQuantity())
                .unitPrice(order.getUnitPrice())
                .totalAmount(order.getTotalAmount())
                .status(order.getStatus())
                .updatedAt(order.getUpdatedAt())
                .build();

        orderByAccountRepository.save(orderByAccount);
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

    private OrderResponse mapToResponse(OrderByAccount order) {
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
