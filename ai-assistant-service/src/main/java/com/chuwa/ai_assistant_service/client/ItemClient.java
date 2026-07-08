package com.chuwa.ai_assistant_service.client;

import com.chuwa.ai_assistant_service.dto.ItemResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;

import java.util.List;

@FeignClient(name = "item-service", url = "${item-service.url}")
public interface ItemClient {

    @GetMapping("/api/items")
    List<ItemResponse> getAllItems();
}
