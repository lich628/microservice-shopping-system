package com.chuwa.order_service.dto;

import com.chuwa.order_service.enums.OrderStatus;
import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Getter
@Builder
public class OrderResponse {

    private UUID id;

    private Long accountId;

    private String itemId;

    private String itemName;

    private Integer quantity;

    private BigDecimal unitPrice;

    private BigDecimal totalAmount;

    private OrderStatus status;

    private Instant createdAt;

    private Instant updatedAt;
}
