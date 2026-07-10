package com.chuwa.payment_service.service;

import com.chuwa.payment_service.client.OrderClient;
import com.chuwa.payment_service.dto.OrderResponse;
import com.chuwa.payment_service.dto.PaymentResponse;
import com.chuwa.payment_service.dto.SubmitPaymentRequest;
import com.chuwa.payment_service.entity.Payment;
import com.chuwa.payment_service.enums.OrderStatus;
import com.chuwa.payment_service.enums.PaymentStatus;
import com.chuwa.payment_service.event.OrderEvent;
import com.chuwa.payment_service.exception.ApiException;
import com.chuwa.payment_service.kafka.PaymentEventProducer;
import com.chuwa.payment_service.repository.PaymentRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PaymentServiceTest {

    @Mock
    private PaymentRepository paymentRepository;

    @Mock
    private PaymentEventProducer paymentEventProducer;

    @Mock
    private OrderClient orderClient;

    @InjectMocks
    private PaymentService paymentService;

    @Test
    void createPendingPaymentCreatesOnePendingPaymentForOrderCreatedEvent() {
        UUID orderId = UUID.randomUUID();
        OrderEvent event = orderEvent(orderId);

        when(paymentRepository.findByOrderIdOrderByCreatedAtDesc(orderId)).thenReturn(List.of());
        when(paymentRepository.save(any(Payment.class))).thenAnswer(invocation -> invocation.getArgument(0));

        paymentService.createPendingPayment(event);

        verify(paymentRepository).save(org.mockito.ArgumentMatchers.argThat(payment ->
                payment.getOrderId().equals(orderId)
                        && payment.getAccountId().equals(10L)
                        && payment.getAmount().compareTo(new BigDecimal("99.98")) == 0
                        && payment.getPaymentMethod().equals("UNSELECTED")
                        && payment.getStatus() == PaymentStatus.PENDING
                        && payment.getIdempotencyKey().equals("ORDER_CREATED-" + orderId)
        ));
    }

    @Test
    void submitPaymentMarksPendingPaymentSuccessfulAndPublishesSuccessEvent() {
        UUID orderId = UUID.randomUUID();
        Payment pending = pendingPayment(orderId);
        SubmitPaymentRequest request = submitPaymentRequest(orderId);

        when(paymentRepository.findByIdempotencyKey("pay-key-1")).thenReturn(Optional.empty());
        when(paymentRepository.findFirstByOrderIdAndStatusOrderByCreatedAtDesc(orderId, PaymentStatus.SUCCESS)).thenReturn(Optional.empty());
        when(orderClient.getOrderById(orderId)).thenReturn(payableOrder(orderId));
        when(paymentRepository.findFirstByOrderIdAndStatusOrderByCreatedAtDesc(orderId, PaymentStatus.PENDING)).thenReturn(Optional.of(pending));
        when(paymentRepository.save(any(Payment.class))).thenAnswer(invocation -> invocation.getArgument(0));

        PaymentResponse response = paymentService.submitPayment(request, "pay-key-1", 10L);

        assertThat(response.getStatus()).isEqualTo(PaymentStatus.SUCCESS);
        assertThat(response.getPaymentMethod()).isEqualTo("CARD");
        assertThat(response.getIdempotencyKey()).isEqualTo("pay-key-1");
        verify(paymentEventProducer).publishPaymentSuccess(pending);
    }

    @Test
    void submitPaymentRejectsMissingIdempotencyKey() {
        assertThatThrownBy(() -> paymentService.submitPayment(new SubmitPaymentRequest(), " "))
                .isInstanceOf(ApiException.class)
                .hasMessage("Idempotency-Key header is required")
                .extracting("status")
                .isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void cancelPendingPaymentMarksPendingPaymentCancelled() {
        UUID orderId = UUID.randomUUID();
        Payment pending = pendingPayment(orderId);

        when(paymentRepository.findFirstByOrderIdAndStatusOrderByCreatedAtDesc(orderId, PaymentStatus.PENDING))
                .thenReturn(Optional.of(pending));
        when(paymentRepository.save(any(Payment.class))).thenAnswer(invocation -> invocation.getArgument(0));

        paymentService.cancelPendingPayment(orderId);

        assertThat(pending.getStatus()).isEqualTo(PaymentStatus.CANCELLED);
        verify(paymentRepository).save(pending);
    }

    @Test
    void refundPaymentRequiresSuccessfulPayment() {
        Payment pending = pendingPayment(UUID.randomUUID());
        pending.setStatus(PaymentStatus.PENDING);

        when(paymentRepository.findById(1L)).thenReturn(Optional.of(pending));

        assertThatThrownBy(() -> paymentService.refundPayment(1L, 10L))
                .isInstanceOf(ApiException.class)
                .hasMessage("Only successful payments can be refunded")
                .extracting("status")
                .isEqualTo(HttpStatus.BAD_REQUEST);
        verify(paymentEventProducer, never()).publishPaymentRefunded(any());
    }

    @Test
    void refundPaymentMarksSuccessPaymentRefundedAndPublishesEvent() {
        Payment success = pendingPayment(UUID.randomUUID());
        success.setStatus(PaymentStatus.SUCCESS);

        when(paymentRepository.findById(1L)).thenReturn(Optional.of(success));
        when(paymentRepository.save(any(Payment.class))).thenAnswer(invocation -> invocation.getArgument(0));

        PaymentResponse response = paymentService.refundPayment(1L, 10L);

        assertThat(response.getStatus()).isEqualTo(PaymentStatus.REFUNDED);
        verify(paymentEventProducer).publishPaymentRefunded(success);
    }

    private SubmitPaymentRequest submitPaymentRequest(UUID orderId) {
        SubmitPaymentRequest request = new SubmitPaymentRequest();
        request.setOrderId(orderId);
        request.setAccountId(10L);
        request.setAmount(new BigDecimal("99.98"));
        request.setPaymentMethod("CARD");
        return request;
    }

    private OrderResponse payableOrder(UUID orderId) {
        OrderResponse order = new OrderResponse();
        order.setId(orderId);
        order.setAccountId(10L);
        order.setTotalAmount(new BigDecimal("99.98"));
        order.setStatus(OrderStatus.CREATED);
        return order;
    }

    private OrderEvent orderEvent(UUID orderId) {
        OrderEvent event = new OrderEvent();
        event.setOrderId(orderId);
        event.setAccountId(10L);
        event.setTotalAmount(new BigDecimal("99.98"));
        return event;
    }

    private Payment pendingPayment(UUID orderId) {
        Instant now = Instant.now();
        return Payment.builder()
                .id(1L)
                .orderId(orderId)
                .accountId(10L)
                .amount(new BigDecimal("99.98"))
                .paymentMethod("UNSELECTED")
                .status(PaymentStatus.PENDING)
                .transactionId("PENDING-1")
                .idempotencyKey("ORDER_CREATED-" + orderId)
                .createdAt(now)
                .updatedAt(now)
                .build();
    }
}
