package com.chuwa.payment_service.event;

import com.chuwa.payment_service.enums.OrderStatus;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Getter
@Setter
public class OrderEvent {

    private UUID eventId;
    private String eventType;
    private UUID orderId;
    private Long accountId;
    private String itemId;
    private String itemName;
    private Integer quantity;
    private BigDecimal unitPrice;
    private BigDecimal totalAmount;
    private OrderStatus status;
    private Instant createdAt;
}
