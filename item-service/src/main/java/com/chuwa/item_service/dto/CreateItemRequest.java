package com.chuwa.item_service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CreateItemRequest {

    @NotBlank(message = "Name must not be blank")
    private String name;

    @NotNull(message = "Unit price is required")
    @Positive(message = "Unit price must be positive")
    private BigDecimal unitPrice;

    private List<String> pictureUrls;

    @NotBlank(message = "UPC must not be blank")
    private String upc;

    private Map<String, Object> metadata;

    @NotNull(message = "Inventory is required")
    @PositiveOrZero(message = "Inventory must not be negative")
    private Integer inventory;
}
