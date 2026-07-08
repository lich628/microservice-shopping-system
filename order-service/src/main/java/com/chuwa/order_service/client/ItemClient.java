package com.chuwa.order_service.client;

import com.chuwa.order_service.dto.ItemResponse;
import com.chuwa.order_service.dto.UpdateInventoryRequest;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;

@FeignClient(
        name = "item-service",
        url = "http://localhost:8082",
        path = "/api/items"
)
public interface ItemClient {

    @GetMapping("/{id}")
    ItemResponse getItemById(@PathVariable("id") String id);

    @PutMapping("/{id}/inventory")
    ItemResponse updateInventory(
            @PathVariable("id") String id,
            @RequestBody UpdateInventoryRequest request
    );
}
