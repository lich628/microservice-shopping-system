package com.chuwa.account_service.service;

import com.chuwa.account_service.dto.AccountResponse;
import com.chuwa.account_service.dto.UpdateAccountRequest;
import com.chuwa.account_service.entity.Account;
import com.chuwa.account_service.exception.ApiException;
import com.chuwa.account_service.repository.AccountRepository;
import com.chuwa.account_service.security.JwtService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AccountServiceTest {

    @Mock
    private AccountRepository accountRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtService jwtService;

    @InjectMocks
    private AccountService accountService;

    @Test
    void updateAccountChangesEmailProfileAndPasswordWhenPasswordProvided() {
        Account account = Account.builder()
                .id(1L)
                .email("old@example.com")
                .name("Old Name")
                .password("old-hash")
                .build();

        UpdateAccountRequest request = new UpdateAccountRequest();
        request.setEmail("new@example.com");
        request.setName("New Name");
        request.setPassword("secret123");
        request.setShippingAddress("123 Main St");
        request.setBillingAddress("456 Billing Ave");
        request.setPaymentMethod("CARD");

        when(accountRepository.findById(1L)).thenReturn(Optional.of(account));
        when(accountRepository.findByEmail("new@example.com")).thenReturn(Optional.empty());
        when(passwordEncoder.encode("secret123")).thenReturn("new-hash");
        when(accountRepository.save(any(Account.class))).thenAnswer(invocation -> invocation.getArgument(0));

        AccountResponse response = accountService.updateAccount(1L, request);

        assertThat(response.getEmail()).isEqualTo("new@example.com");
        assertThat(response.getName()).isEqualTo("New Name");
        assertThat(response.getShippingAddress()).isEqualTo("123 Main St");
        assertThat(account.getPassword()).isEqualTo("new-hash");
        verify(accountRepository).save(account);
    }

    @Test
    void updateAccountRejectsDuplicateEmailOwnedByAnotherAccount() {
        Account account = Account.builder()
                .id(1L)
                .email("old@example.com")
                .name("Old Name")
                .password("old-hash")
                .build();
        Account duplicate = Account.builder()
                .id(2L)
                .email("taken@example.com")
                .name("Other User")
                .password("hash")
                .build();

        UpdateAccountRequest request = new UpdateAccountRequest();
        request.setEmail("taken@example.com");
        request.setName("New Name");

        when(accountRepository.findById(1L)).thenReturn(Optional.of(account));
        when(accountRepository.findByEmail("taken@example.com")).thenReturn(Optional.of(duplicate));

        assertThatThrownBy(() -> accountService.updateAccount(1L, request))
                .isInstanceOf(ApiException.class)
                .hasMessage("Email already exists")
                .extracting("status")
                .isEqualTo(HttpStatus.BAD_REQUEST);
    }
}
