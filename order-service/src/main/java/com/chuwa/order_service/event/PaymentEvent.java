package com.chuwa.order_service.event;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class PaymentEvent {

    private UUID eventId;
    private String eventType;
    private Long paymentId;
    private UUID orderId;
    private Long accountId;
    private BigDecimal amount;
    private String paymentStatus;
    private String transactionId;
    private Instant createdAt;
}
