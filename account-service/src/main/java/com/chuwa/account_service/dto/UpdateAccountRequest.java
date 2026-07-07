package com.chuwa.account_service.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateAccountRequest {

    @NotBlank(message = "Name is required")
    private String name;

    private String shippingAddress;

    private String billingAddress;

    private String paymentMethod;
}