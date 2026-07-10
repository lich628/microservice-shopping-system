package com.chuwa.payment_service.kafka;

import com.chuwa.payment_service.event.OrderEvent;
import com.chuwa.payment_service.service.PaymentService;
import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

class OrderEventConsumerTest {

    private final PaymentService paymentService = mock(PaymentService.class);
    private final OrderEventConsumer consumer = new OrderEventConsumer(paymentService);

    @Test
    void orderCreatedEventCreatesPendingPayment() {
        OrderEvent event = event("ORDER_CREATED");

        consumer.consumeOrderEvent(event);

        verify(paymentService).createPendingPayment(event);
        verify(paymentService, never()).cancelPendingPayment(event.getOrderId());
    }

    @Test
    void orderCancelledEventCancelsPendingPayment() {
        OrderEvent event = event("ORDER_CANCELLED");

        consumer.consumeOrderEvent(event);

        verify(paymentService).cancelPendingPayment(event.getOrderId());
        verify(paymentService, never()).createPendingPayment(event);
    }

    private OrderEvent event(String type) {
        OrderEvent event = new OrderEvent();
        event.setEventId(UUID.randomUUID());
        event.setEventType(type);
        event.setOrderId(UUID.randomUUID());
        return event;
    }
}
