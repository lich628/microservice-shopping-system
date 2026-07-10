package com.chuwa.account_service.service;

import com.chuwa.account_service.dto.*;
import com.chuwa.account_service.entity.Account;
import com.chuwa.account_service.exception.ApiException;
import com.chuwa.account_service.repository.AccountRepository;
import com.chuwa.account_service.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AccountService {

    private final AccountRepository accountRepository;
    private final PasswordEncoder passwordEncoder;

    private final JwtService jwtService;

    public AccountResponse register(RegisterRequest request) {
        if (accountRepository.existsByEmail(request.getEmail())) {
            throw new ApiException("Email already exists", HttpStatus.BAD_REQUEST);
        }

        Account account = Account.builder()
                .email(request.getEmail())
                .name(request.getName())
                .password(passwordEncoder.encode(request.getPassword()))
                .shippingAddress(request.getShippingAddress())
                .billingAddress(request.getBillingAddress())
                .paymentMethod(request.getPaymentMethod())
                .build();

        Account savedAccount = accountRepository.save(account);

        return mapToResponse(savedAccount);
    }

    private AccountResponse mapToResponse(Account account) {
        return AccountResponse.builder()
                .id(account.getId())
                .email(account.getEmail())
                .name(account.getName())
                .shippingAddress(account.getShippingAddress())
                .billingAddress(account.getBillingAddress())
                .paymentMethod(account.getPaymentMethod())
                .build();
    }

    public LoginResponse login(LoginRequest request) {
        Account account = accountRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new ApiException("Invalid email or password", HttpStatus.UNAUTHORIZED));

        if (!passwordEncoder.matches(request.getPassword(), account.getPassword())) {
            throw new ApiException("Invalid email or password", HttpStatus.UNAUTHORIZED);
        }

        String token = jwtService.generateToken(account.getId(), account.getEmail());

        return new LoginResponse(
                account.getId(),
                account.getEmail(),
                account.getName(),
                token,
                "Bearer"
        );
    }

    public AccountResponse getAccountById(Long id) {
        Account account = accountRepository.findById(id)
                .orElseThrow(() -> new ApiException("Account not found", HttpStatus.NOT_FOUND));

        return mapToResponse(account);
    }

    public AccountResponse updateAccount(Long id, UpdateAccountRequest request) {
        Account account = accountRepository.findById(id)
                .orElseThrow(() -> new ApiException("Account not found", HttpStatus.NOT_FOUND));

        if (request.getEmail() != null && !request.getEmail().isBlank()) {
            String email = request.getEmail().trim();
            accountRepository.findByEmail(email)
                    .filter(existingAccount -> !existingAccount.getId().equals(id))
                    .ifPresent(existingAccount -> {
                        throw new ApiException("Email already exists", HttpStatus.BAD_REQUEST);
                    });
            account.setEmail(email);
        }

        account.setName(request.getName().trim());

        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            account.setPassword(passwordEncoder.encode(request.getPassword()));
        }

        account.setShippingAddress(request.getShippingAddress());
        account.setBillingAddress(request.getBillingAddress());
        account.setPaymentMethod(request.getPaymentMethod());

        Account updatedAccount = accountRepository.save(account);

        return mapToResponse(updatedAccount);
    }
}
