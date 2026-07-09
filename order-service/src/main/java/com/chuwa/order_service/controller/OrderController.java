package com.chuwa.order_service.controller;

import com.chuwa.order_service.dto.CreateOrderRequest;
import com.chuwa.order_service.dto.OrderResponse;
import com.chuwa.order_service.dto.UpdateOrderRequest;
import com.chuwa.order_service.service.OrderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OrderResponse createOrder(
            @Valid @RequestBody CreateOrderRequest request,
            Authentication authentication
    ) {
        return orderService.createOrder(request, authenticatedAccountId(authentication));
    }

    @GetMapping("/{id}")
    public OrderResponse getOrderById(@PathVariable UUID id, Authentication authentication) {
        return orderService.getOrderById(id, authenticatedAccountId(authentication));
    }

    @GetMapping("/account/{accountId}")
    public List<OrderResponse> getOrdersByAccountId(
            @PathVariable Long accountId,
            Authentication authentication
    ) {
        return orderService.getOrdersByAccountId(accountId, authenticatedAccountId(authentication));
    }

    @PutMapping("/{id}")
    public OrderResponse updateOrder(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateOrderRequest request,
            Authentication authentication
    ) {
        return orderService.updateOrder(id, request, authenticatedAccountId(authentication));
    }

    @PutMapping("/{id}/cancel")
    public OrderResponse cancelOrder(@PathVariable UUID id, Authentication authentication) {
        return orderService.cancelOrder(id, authenticatedAccountId(authentication));
    }

    private Long authenticatedAccountId(Authentication authentication) {
        return (Long) authentication.getPrincipal();
    }
}
