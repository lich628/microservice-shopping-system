package com.chuwa.item_service.document;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;
import org.springframework.data.mongodb.core.mapping.FieldType;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Document(collection = "items")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Item {

    @Id
    private String id;

    private String name;

    @Field(targetType = FieldType.DECIMAL128)
    private BigDecimal unitPrice;

    private List<String> pictureUrls;

    private String upc;

    private Map<String, Object> metadata;

    private Integer inventory;
}
