package com.chuwa.payment_service.repository;

import com.chuwa.payment_service.entity.Payment;
import com.chuwa.payment_service.enums.PaymentStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    Optional<Payment> findByIdempotencyKey(String idempotencyKey);

    Optional<Payment> findByOrderId(UUID orderId);

    Optional<Payment> findFirstByOrderIdAndStatusOrderByCreatedAtDesc(
            UUID orderId,
            PaymentStatus status
    );

    List<Payment> findByOrderIdOrderByCreatedAtDesc(UUID orderId);
}
