package com.chuwa.order_service.kafka;

import com.chuwa.order_service.entity.Order;
import com.chuwa.order_service.event.OrderEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import java.util.UUID;

@Component
@RequiredArgsConstructor
public class OrderEventProducer {

    private static final String ORDER_EVENTS_TOPIC = "order-events";
    private static final String ORDER_CREATED = "ORDER_CREATED";
    private static final String ORDER_CANCELLED = "ORDER_CANCELLED";

    private final KafkaTemplate<String, OrderEvent> kafkaTemplate;

    public void publishOrderCreatedEvent(Order order) {
        publishOrderEvent(order, ORDER_CREATED);
    }

    public void publishOrderCancelledEvent(Order order) {
        publishOrderEvent(order, ORDER_CANCELLED);
    }

    private void publishOrderEvent(Order order, String eventType) {
        OrderEvent event = OrderEvent.builder()
                .eventId(UUID.randomUUID())
                .eventType(eventType)
                .orderId(order.getId())
                .accountId(order.getAccountId())
                .itemId(order.getItemId())
                .itemName(order.getItemName())
                .quantity(order.getQuantity())
                .unitPrice(order.getUnitPrice())
                .totalAmount(order.getTotalAmount())
                .status(order.getStatus())
                .createdAt(order.getUpdatedAt())
                .build();

        kafkaTemplate.send(ORDER_EVENTS_TOPIC, order.getId().toString(), event);
    }
}
