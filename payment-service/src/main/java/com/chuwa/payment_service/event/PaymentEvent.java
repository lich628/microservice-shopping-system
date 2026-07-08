package com.chuwa.payment_service.event;

import com.chuwa.payment_service.enums.PaymentStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentEvent {

    private UUID eventId;
    private String eventType;
    private Long paymentId;
    private UUID orderId;
    private Long accountId;
    private BigDecimal amount;
    private PaymentStatus paymentStatus;
    private String transactionId;
    private Instant createdAt;
}
