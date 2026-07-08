package com.chuwa.order_service.kafka;

import com.chuwa.order_service.event.PaymentEvent;
import com.chuwa.order_service.service.OrderService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class PaymentEventConsumer {

    private static final String PAYMENT_SUCCESS = "PAYMENT_SUCCESS";

    private final OrderService orderService;

    @KafkaListener(topics = "payment-events")
    public void consumePaymentEvent(PaymentEvent event) {
        log.info(
                "Received payment event: eventId={}, eventType={}, orderId={}, paymentId={}",
                event.getEventId(),
                event.getEventType(),
                event.getOrderId(),
                event.getPaymentId()
        );

        if (!PAYMENT_SUCCESS.equals(event.getEventType())) {
            log.info("Ignoring unsupported payment event type: {}", event.getEventType());
            return;
        }

        if (event.getOrderId() == null) {
            log.warn("Ignoring PAYMENT_SUCCESS event without an orderId: {}", event.getEventId());
            return;
        }

        orderService.markOrderAsPaid(event.getOrderId());
    }
}
