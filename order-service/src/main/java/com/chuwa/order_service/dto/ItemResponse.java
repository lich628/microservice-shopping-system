package com.chuwa.order_service.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ItemResponse {

    private String id;
    private String name;
    private BigDecimal unitPrice;
    private List<String> pictureUrls;
    private String upc;
    private Map<String, Object> metadata;
    private Integer inventory;
}
