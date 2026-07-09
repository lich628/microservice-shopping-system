package com.chuwa.payment_service.client;

import com.chuwa.payment_service.dto.OrderResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.UUID;

@FeignClient(name = "order-service", url = "${order-service.url}")
public interface OrderClient {

    @GetMapping("/api/orders/{id}")
    OrderResponse getOrderById(@PathVariable("id") UUID id);
}
