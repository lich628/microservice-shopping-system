package com.chuwa.item_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Data
@Builder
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
