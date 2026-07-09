package com.chuwa.order_service.entity;

import com.chuwa.order_service.enums.OrderStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.data.cassandra.core.mapping.PrimaryKey;
import org.springframework.data.cassandra.core.mapping.Table;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Table("orders_by_account")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OrderByAccount {

    @PrimaryKey
    private OrderByAccountKey key;

    private String itemId;

    private String itemName;

    private Integer quantity;

    private BigDecimal unitPrice;

    private BigDecimal totalAmount;

    private OrderStatus status;

    private Instant updatedAt;

    public Long getAccountId() {
        return key.getAccountId();
    }

    public UUID getId() {
        return key.getId();
    }

    public Instant getCreatedAt() {
        return key.getCreatedAt();
    }
}
