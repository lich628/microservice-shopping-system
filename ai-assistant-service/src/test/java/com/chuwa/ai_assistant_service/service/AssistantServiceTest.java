package com.chuwa.ai_assistant_service.service;

import com.chuwa.ai_assistant_service.client.ItemClient;
import com.chuwa.ai_assistant_service.dto.ChatRequest;
import com.chuwa.ai_assistant_service.dto.ChatResponse;
import com.chuwa.ai_assistant_service.dto.ItemResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.ai.chat.client.ChatClient;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AssistantServiceTest {

    @Mock
    private ChatClient.Builder chatClientBuilder;

    @Mock
    private ChatClient chatClient;

    @Mock
    private ChatClient.ChatClientRequestSpec requestSpec;

    @Mock
    private ChatClient.CallResponseSpec callResponseSpec;

    @Mock
    private ItemClient itemClient;

    private AssistantService assistantService;

    @BeforeEach
    void setUp() {
        when(chatClientBuilder.build()).thenReturn(chatClient);
        assistantService = new AssistantService(chatClientBuilder, itemClient);
    }

    @Test
    void chatLoadsCatalogForProductQuestionAndReturnsTrimmedReply() {
        ChatRequest request = request("Recommend a product for gaming");
        ItemResponse keyboard = new ItemResponse(
                "item-1",
                "Mechanical Keyboard",
                new BigDecimal("89.99"),
                List.of("https://example.com/keyboard.jpg"),
                "UPC-KEYBOARD",
                Map.of("category", "gaming"),
                12
        );
        when(itemClient.getAllItems()).thenReturn(List.of(keyboard));
        stubChatReply("  The Mechanical Keyboard is a good gaming choice.  ");

        ChatResponse response = assistantService.chat(request);

        assertThat(response.getReply()).isEqualTo("The Mechanical Keyboard is a good gaming choice.");
        verify(itemClient).getAllItems();

        ArgumentCaptor<String> userPromptCaptor = ArgumentCaptor.forClass(String.class);
        verify(requestSpec).user(userPromptCaptor.capture());
        assertThat(userPromptCaptor.getValue())
                .contains("Recommend a product for gaming")
                .contains("Mechanical Keyboard")
                .contains("89.99")
                .contains("inventory: 12");
    }

    @Test
    void chatDoesNotLoadCatalogForGeneralCheckoutQuestion() {
        ChatRequest request = request("How do I checkout and pay?");
        stubChatReply("Create an order, then submit payment.");

        ChatResponse response = assistantService.chat(request);

        assertThat(response.getReply()).isEqualTo("Create an order, then submit payment.");
        verify(itemClient, never()).getAllItems();

        ArgumentCaptor<String> userPromptCaptor = ArgumentCaptor.forClass(String.class);
        verify(requestSpec).user(userPromptCaptor.capture());
        assertThat(userPromptCaptor.getValue())
                .contains("How do I checkout and pay?")
                .contains("Product catalog was not requested for this question.");
    }

    private ChatRequest request(String message) {
        ChatRequest request = new ChatRequest();
        request.setMessage(message);
        return request;
    }

    private void stubChatReply(String reply) {
        when(chatClient.prompt()).thenReturn(requestSpec);
        when(requestSpec.system(anyString())).thenReturn(requestSpec);
        when(requestSpec.user(anyString())).thenReturn(requestSpec);
        when(requestSpec.call()).thenReturn(callResponseSpec);
        when(callResponseSpec.content()).thenReturn(reply);
    }
}
