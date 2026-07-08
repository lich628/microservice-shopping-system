package com.chuwa.payment_service.service;

import com.chuwa.payment_service.dto.PaymentResponse;
import com.chuwa.payment_service.dto.SubmitPaymentRequest;
import com.chuwa.payment_service.dto.UpdatePaymentRequest;
import com.chuwa.payment_service.entity.Payment;
import com.chuwa.payment_service.enums.PaymentStatus;
import com.chuwa.payment_service.exception.ApiException;
import com.chuwa.payment_service.kafka.PaymentEventProducer;
import com.chuwa.payment_service.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final PaymentEventProducer paymentEventProducer;

    public PaymentResponse submitPayment(SubmitPaymentRequest request, String idempotencyKey) {
        if (idempotencyKey == null || idempotencyKey.isBlank()) {
            throw new ApiException("Idempotency-Key header is required", HttpStatus.BAD_REQUEST);
        }

        String normalizedKey = idempotencyKey.trim();

        return paymentRepository.findByIdempotencyKey(normalizedKey)
                .map(this::mapToResponse)
                .orElseGet(() -> createPayment(request, normalizedKey));
    }

    public PaymentResponse getPaymentById(Long id) {
        return mapToResponse(findPaymentById(id));
    }

    public PaymentResponse getPaymentByOrderId(UUID orderId) {
        Payment payment = paymentRepository.findByOrderId(orderId)
                .orElseThrow(() -> new ApiException("Payment not found", HttpStatus.NOT_FOUND));

        return mapToResponse(payment);
    }

    public PaymentResponse updatePayment(Long id, UpdatePaymentRequest request) {
        Payment payment = findPaymentById(id);

        payment.setAmount(request.getAmount());
        payment.setPaymentMethod(request.getPaymentMethod());
        payment.setStatus(request.getStatus());
        payment.setUpdatedAt(Instant.now());

        return mapToResponse(paymentRepository.save(payment));
    }

    public PaymentResponse refundPayment(Long id) {
        Payment payment = findPaymentById(id);

        if (payment.getStatus() != PaymentStatus.SUCCESS) {
            throw new ApiException("Only successful payments can be refunded", HttpStatus.BAD_REQUEST);
        }

        payment.setStatus(PaymentStatus.REFUNDED);
        payment.setUpdatedAt(Instant.now());

        return mapToResponse(paymentRepository.save(payment));
    }

    private PaymentResponse createPayment(SubmitPaymentRequest request, String idempotencyKey) {
        Instant now = Instant.now();

        Payment payment = Payment.builder()
                .orderId(request.getOrderId())
                .accountId(request.getAccountId())
                .amount(request.getAmount())
                .paymentMethod(request.getPaymentMethod())
                .status(PaymentStatus.SUCCESS)
                .transactionId(UUID.randomUUID().toString())
                .idempotencyKey(idempotencyKey)
                .createdAt(now)
                .updatedAt(now)
                .build();

        Payment savedPayment = paymentRepository.save(payment);
        paymentEventProducer.publishPaymentSuccess(savedPayment);

        return mapToResponse(savedPayment);
    }

    private Payment findPaymentById(Long id) {
        return paymentRepository.findById(id)
                .orElseThrow(() -> new ApiException("Payment not found", HttpStatus.NOT_FOUND));
    }

    private PaymentResponse mapToResponse(Payment payment) {
        return PaymentResponse.builder()
                .id(payment.getId())
                .orderId(payment.getOrderId())
                .accountId(payment.getAccountId())
                .amount(payment.getAmount())
                .paymentMethod(payment.getPaymentMethod())
                .status(payment.getStatus())
                .transactionId(payment.getTransactionId())
                .idempotencyKey(payment.getIdempotencyKey())
                .createdAt(payment.getCreatedAt())
                .updatedAt(payment.getUpdatedAt())
                .build();
    }
}
