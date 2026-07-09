package com.chuwa.payment_service.controller;

import com.chuwa.payment_service.dto.PaymentResponse;
import com.chuwa.payment_service.dto.SubmitPaymentRequest;
import com.chuwa.payment_service.dto.UpdatePaymentRequest;
import com.chuwa.payment_service.service.PaymentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PaymentResponse submitPayment(
            @Valid @RequestBody SubmitPaymentRequest request,
            @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey,
            Authentication authentication
    ) {
        return paymentService.submitPayment(request, idempotencyKey, authenticatedAccountId(authentication));
    }

    @GetMapping("/{id}")
    public PaymentResponse getPaymentById(@PathVariable Long id, Authentication authentication) {
        return paymentService.getPaymentById(id, authenticatedAccountId(authentication));
    }

    @GetMapping("/order/{orderId}")
    public PaymentResponse getPaymentByOrderId(@PathVariable UUID orderId, Authentication authentication) {
        return paymentService.getPaymentByOrderId(orderId, authenticatedAccountId(authentication));
    }

    @PutMapping("/{id}")
    public PaymentResponse updatePayment(
            @PathVariable Long id,
            @Valid @RequestBody UpdatePaymentRequest request,
            Authentication authentication
    ) {
        return paymentService.updatePayment(id, request, authenticatedAccountId(authentication));
    }

    @PutMapping("/{id}/refund")
    public PaymentResponse refundPayment(@PathVariable Long id, Authentication authentication) {
        return paymentService.refundPayment(id, authenticatedAccountId(authentication));
    }

    private Long authenticatedAccountId(Authentication authentication) {
        return (Long) authentication.getPrincipal();
    }
}
