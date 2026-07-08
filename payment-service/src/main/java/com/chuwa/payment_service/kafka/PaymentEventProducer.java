package com.chuwa.payment_service.kafka;

import com.chuwa.payment_service.entity.Payment;
import com.chuwa.payment_service.event.PaymentEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import java.util.UUID;

@Component
@RequiredArgsConstructor
public class PaymentEventProducer {

    private static final String PAYMENT_EVENTS_TOPIC = "payment-events";
    private static final String PAYMENT_SUCCESS = "PAYMENT_SUCCESS";

    private final KafkaTemplate<String, PaymentEvent> kafkaTemplate;

    public void publishPaymentSuccess(Payment payment) {
        PaymentEvent event = PaymentEvent.builder()
                .eventId(UUID.randomUUID())
                .eventType(PAYMENT_SUCCESS)
                .paymentId(payment.getId())
                .orderId(payment.getOrderId())
                .accountId(payment.getAccountId())
                .amount(payment.getAmount())
                .paymentStatus(payment.getStatus())
                .transactionId(payment.getTransactionId())
                .createdAt(payment.getCreatedAt())
                .build();

        kafkaTemplate.send(
                PAYMENT_EVENTS_TOPIC,
                payment.getOrderId().toString(),
                event
        );
    }
}
