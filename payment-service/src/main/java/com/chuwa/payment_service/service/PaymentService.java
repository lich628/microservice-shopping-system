package com.chuwa.payment_service.service;

import com.chuwa.payment_service.client.OrderClient;
import com.chuwa.payment_service.dto.OrderResponse;
import com.chuwa.payment_service.dto.PaymentResponse;
import com.chuwa.payment_service.dto.SubmitPaymentRequest;
import com.chuwa.payment_service.dto.UpdatePaymentRequest;
import com.chuwa.payment_service.entity.Payment;
import com.chuwa.payment_service.enums.OrderStatus;
import com.chuwa.payment_service.enums.PaymentStatus;
import com.chuwa.payment_service.event.OrderEvent;
import com.chuwa.payment_service.exception.ApiException;
import com.chuwa.payment_service.kafka.PaymentEventProducer;
import com.chuwa.payment_service.repository.PaymentRepository;
import feign.FeignException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PaymentService {

    private static final String UNSELECTED_PAYMENT_METHOD = "UNSELECTED";
    private static final String PENDING_TRANSACTION_PREFIX = "PENDING-";
    private static final String ORDER_CREATED_IDEMPOTENCY_PREFIX = "ORDER_CREATED-";

    private final PaymentRepository paymentRepository;
    private final PaymentEventProducer paymentEventProducer;
    private final OrderClient orderClient;

    public PaymentResponse submitPayment(SubmitPaymentRequest request, String idempotencyKey) {
        if (idempotencyKey == null || idempotencyKey.isBlank()) {
            throw new ApiException("Idempotency-Key header is required", HttpStatus.BAD_REQUEST);
        }

        String normalizedKey = idempotencyKey.trim();

        return paymentRepository.findByIdempotencyKey(normalizedKey)
                .map(existingPayment -> {
                    validateIdempotentRetry(existingPayment, request);
                    return mapToResponse(existingPayment);
                })
                .orElseGet(() -> submitNewPayment(request, normalizedKey));
    }

    public PaymentResponse submitPayment(
            SubmitPaymentRequest request,
            String idempotencyKey,
            Long authenticatedAccountId
    ) {
        if (!request.getAccountId().equals(authenticatedAccountId)) {
            throw new ApiException("Payment account does not match authenticated account", HttpStatus.FORBIDDEN);
        }

        return submitPayment(request, idempotencyKey);
    }

    public PaymentResponse getPaymentById(Long id) {
        return mapToResponse(findPaymentById(id));
    }

    public PaymentResponse getPaymentById(Long id, Long authenticatedAccountId) {
        Payment payment = findOwnedPayment(id, authenticatedAccountId);

        return mapToResponse(payment);
    }

    public PaymentResponse getPaymentByOrderId(UUID orderId) {
        Payment payment = paymentRepository.findByOrderIdOrderByCreatedAtDesc(orderId)
                .stream()
                .findFirst()
                .orElseThrow(() -> new ApiException("Payment not found", HttpStatus.NOT_FOUND));

        return mapToResponse(payment);
    }

    public PaymentResponse getPaymentByOrderId(UUID orderId, Long authenticatedAccountId) {
        Payment payment = paymentRepository.findByOrderIdOrderByCreatedAtDesc(orderId)
                .stream()
                .filter(candidate -> candidate.getAccountId().equals(authenticatedAccountId))
                .findFirst()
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

    public PaymentResponse updatePayment(Long id, UpdatePaymentRequest request, Long authenticatedAccountId) {
        Payment payment = findOwnedPayment(id, authenticatedAccountId);

        payment.setAmount(request.getAmount());
        payment.setPaymentMethod(request.getPaymentMethod());
        payment.setStatus(request.getStatus());
        payment.setUpdatedAt(Instant.now());

        return mapToResponse(paymentRepository.save(payment));
    }

    public void createPendingPayment(OrderEvent event) {
        if (event.getOrderId() == null) {
            return;
        }

        if (!paymentRepository.findByOrderIdOrderByCreatedAtDesc(event.getOrderId()).isEmpty()) {
            return;
        }

        Instant now = Instant.now();
        Payment payment = Payment.builder()
                .orderId(event.getOrderId())
                .accountId(event.getAccountId())
                .amount(event.getTotalAmount())
                .paymentMethod(UNSELECTED_PAYMENT_METHOD)
                .status(PaymentStatus.PENDING)
                .transactionId(PENDING_TRANSACTION_PREFIX + UUID.randomUUID())
                .idempotencyKey(ORDER_CREATED_IDEMPOTENCY_PREFIX + event.getOrderId())
                .createdAt(now)
                .updatedAt(now)
                .build();

        paymentRepository.save(payment);
    }

    public void cancelPendingPayment(UUID orderId) {
        paymentRepository.findFirstByOrderIdAndStatusOrderByCreatedAtDesc(orderId, PaymentStatus.PENDING)
                .ifPresent(payment -> {
                    payment.setStatus(PaymentStatus.CANCELLED);
                    payment.setUpdatedAt(Instant.now());
                    paymentRepository.save(payment);
                });
    }

    public PaymentResponse refundPayment(Long id) {
        Payment payment = findPaymentById(id);

        if (payment.getStatus() == PaymentStatus.REFUNDED) {
            return mapToResponse(payment);
        }

        if (payment.getStatus() != PaymentStatus.SUCCESS) {
            throw new ApiException("Only successful payments can be refunded", HttpStatus.BAD_REQUEST);
        }

        payment.setStatus(PaymentStatus.REFUNDED);
        payment.setUpdatedAt(Instant.now());

        Payment refundedPayment = paymentRepository.save(payment);
        paymentEventProducer.publishPaymentRefunded(refundedPayment);

        return mapToResponse(refundedPayment);
    }

    public PaymentResponse refundPayment(Long id, Long authenticatedAccountId) {
        findOwnedPayment(id, authenticatedAccountId);

        return refundPayment(id);
    }

    private PaymentResponse submitNewPayment(SubmitPaymentRequest request, String idempotencyKey) {
        return paymentRepository.findFirstByOrderIdAndStatusOrderByCreatedAtDesc(request.getOrderId(), PaymentStatus.SUCCESS)
                .map(existingPayment -> {
                    validateExistingSuccessfulPayment(existingPayment, request);
                    return mapToResponse(existingPayment);
                })
                .orElseGet(() -> createPayment(request, idempotencyKey));
    }

    private PaymentResponse createPayment(SubmitPaymentRequest request, String idempotencyKey) {
        OrderResponse order = getPayableOrder(request.getOrderId());
        validatePaymentMatchesOrder(request, order);

        Payment payment = paymentRepository.findFirstByOrderIdAndStatusOrderByCreatedAtDesc(
                        request.getOrderId(),
                        PaymentStatus.PENDING
                )
                .map(pendingPayment -> markPendingPaymentSuccessful(pendingPayment, request, idempotencyKey))
                .orElseGet(() -> buildSuccessfulPayment(request, idempotencyKey));

        Payment savedPayment = paymentRepository.save(payment);
        paymentEventProducer.publishPaymentSuccess(savedPayment);

        return mapToResponse(savedPayment);
    }

    private Payment markPendingPaymentSuccessful(
            Payment payment,
            SubmitPaymentRequest request,
            String idempotencyKey
    ) {
        payment.setAmount(request.getAmount());
        payment.setPaymentMethod(request.getPaymentMethod());
        payment.setStatus(PaymentStatus.SUCCESS);
        payment.setTransactionId(UUID.randomUUID().toString());
        payment.setIdempotencyKey(idempotencyKey);
        payment.setUpdatedAt(Instant.now());

        return payment;
    }

    private Payment buildSuccessfulPayment(SubmitPaymentRequest request, String idempotencyKey) {
        Instant now = Instant.now();

        return Payment.builder()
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
    }

    private OrderResponse getPayableOrder(UUID orderId) {
        try {
            OrderResponse order = orderClient.getOrderById(orderId);

            if (order.getStatus() != OrderStatus.CREATED) {
                throw new ApiException(
                        "Only CREATED orders can be paid",
                        HttpStatus.BAD_REQUEST
                );
            }

            return order;
        } catch (FeignException.NotFound ex) {
            throw new ApiException("Order not found", HttpStatus.NOT_FOUND);
        } catch (FeignException.Forbidden ex) {
            throw new ApiException("Forbidden", HttpStatus.FORBIDDEN);
        } catch (FeignException.Unauthorized ex) {
            throw new ApiException("Unauthorized", HttpStatus.UNAUTHORIZED);
        } catch (FeignException ex) {
            throw new ApiException("Order service is unavailable", HttpStatus.SERVICE_UNAVAILABLE);
        }
    }

    private void validatePaymentMatchesOrder(SubmitPaymentRequest request, OrderResponse order) {
        if (!order.getAccountId().equals(request.getAccountId())) {
            throw new ApiException("Payment account does not match order account", HttpStatus.BAD_REQUEST);
        }

        if (compareMoney(order.getTotalAmount(), request.getAmount()) != 0) {
            throw new ApiException("Payment amount does not match order total", HttpStatus.BAD_REQUEST);
        }
    }

    private void validateIdempotentRetry(Payment payment, SubmitPaymentRequest request) {
        if (!isSamePaymentRequest(payment, request)) {
            throw new ApiException(
                    "Idempotency-Key was already used for a different payment request",
                    HttpStatus.CONFLICT
            );
        }
    }

    private void validateExistingSuccessfulPayment(Payment payment, SubmitPaymentRequest request) {
        if (!isSamePaymentRequest(payment, request)) {
            throw new ApiException(
                    "A successful payment already exists for this order with different request details",
                    HttpStatus.CONFLICT
            );
        }
    }

    private boolean isSamePaymentRequest(Payment payment, SubmitPaymentRequest request) {
        return payment.getOrderId().equals(request.getOrderId())
                && payment.getAccountId().equals(request.getAccountId())
                && compareMoney(payment.getAmount(), request.getAmount()) == 0
                && payment.getPaymentMethod().equals(request.getPaymentMethod());
    }

    private int compareMoney(BigDecimal left, BigDecimal right) {
        return left.compareTo(right);
    }

    private Payment findPaymentById(Long id) {
        return paymentRepository.findById(id)
                .orElseThrow(() -> new ApiException("Payment not found", HttpStatus.NOT_FOUND));
    }

    private Payment findOwnedPayment(Long id, Long authenticatedAccountId) {
        Payment payment = findPaymentById(id);

        if (!payment.getAccountId().equals(authenticatedAccountId)) {
            throw new ApiException("Forbidden", HttpStatus.FORBIDDEN);
        }

        return payment;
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
