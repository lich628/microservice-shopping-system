package com.chuwa.payment_service.kafka;

import com.chuwa.payment_service.event.OrderEvent;
import com.chuwa.payment_service.service.PaymentService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class OrderEventConsumer {

    private static final String ORDER_CREATED = "ORDER_CREATED";
    private static final String ORDER_CANCELLED = "ORDER_CANCELLED";

    private final PaymentService paymentService;

    @KafkaListener(topics = "order-events")
    public void consumeOrderEvent(OrderEvent event) {
        log.info(
                "Received order event: eventId={}, eventType={}, orderId={}",
                event.getEventId(),
                event.getEventType(),
                event.getOrderId()
        );

        if (ORDER_CREATED.equals(event.getEventType())) {
            paymentService.createPendingPayment(event);
            return;
        }

        if (ORDER_CANCELLED.equals(event.getEventType())) {
            paymentService.cancelPendingPayment(event.getOrderId());
            return;
        }

        log.info("Ignoring unsupported order event type: {}", event.getEventType());
    }
}
