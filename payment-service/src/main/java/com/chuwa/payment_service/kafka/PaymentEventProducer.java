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
    private static final String PAYMENT_REFUNDED = "PAYMENT_REFUNDED";

    private final KafkaTemplate<String, PaymentEvent> kafkaTemplate;

    public void publishPaymentSuccess(Payment payment) {
        publishPaymentEvent(payment, PAYMENT_SUCCESS);
    }

    public void publishPaymentRefunded(Payment payment) {
        publishPaymentEvent(payment, PAYMENT_REFUNDED);
    }

    private void publishPaymentEvent(Payment payment, String eventType) {
        PaymentEvent event = PaymentEvent.builder()
                .eventId(UUID.randomUUID())
                .eventType(eventType)
                .paymentId(payment.getId())
                .orderId(payment.getOrderId())
                .accountId(payment.getAccountId())
                .amount(payment.getAmount())
                .paymentStatus(payment.getStatus())
                .transactionId(payment.getTransactionId())
                .createdAt(payment.getUpdatedAt())
                .build();

        kafkaTemplate.send(
                PAYMENT_EVENTS_TOPIC,
                payment.getOrderId().toString(),
                event
        );
    }
}
