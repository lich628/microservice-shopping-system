package com.chuwa.ai_assistant_service.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Getter
@Setter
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
