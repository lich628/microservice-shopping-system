package com.chuwa.payment_service.dto;

import com.chuwa.payment_service.enums.PaymentStatus;
import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Getter
@Builder
public class PaymentResponse {

    private Long id;
    private UUID orderId;
    private Long accountId;
    private BigDecimal amount;
    private String paymentMethod;
    private PaymentStatus status;
    private String transactionId;
    private String idempotencyKey;
    private Instant createdAt;
    private Instant updatedAt;
}
