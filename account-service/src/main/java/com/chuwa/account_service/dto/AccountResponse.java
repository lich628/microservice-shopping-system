package com.chuwa.account_service.dto;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class AccountResponse {

    private Long id;

    private String email;

    private String name;

    private String shippingAddress;

    private String billingAddress;

    private String paymentMethod;
}