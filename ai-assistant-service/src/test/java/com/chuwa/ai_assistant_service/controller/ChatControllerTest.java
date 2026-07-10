package com.chuwa.ai_assistant_service.controller;

import com.chuwa.ai_assistant_service.dto.ChatRequest;
import com.chuwa.ai_assistant_service.dto.ChatResponse;
import com.chuwa.ai_assistant_service.service.AssistantService;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ChatControllerTest {

    private final AssistantService assistantService = mock(AssistantService.class);
    private final ChatController chatController = new ChatController(assistantService);

    @Test
    void healthReturnsUpStatus() {
        Map<String, String> response = chatController.health();

        assertThat(response).containsEntry("status", "UP");
    }

    @Test
    void chatDelegatesToAssistantService() {
        ChatRequest request = new ChatRequest();
        request.setMessage("What products are available?");
        ChatResponse expected = new ChatResponse("Here are the available products.");

        when(assistantService.chat(request)).thenReturn(expected);

        ChatResponse response = chatController.chat(request);

        assertThat(response).isSameAs(expected);
        verify(assistantService).chat(request);
    }
}
