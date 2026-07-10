package com.chuwa.item_service.service;

import com.chuwa.item_service.document.Item;
import com.chuwa.item_service.dto.ItemResponse;
import com.chuwa.item_service.dto.UpdateInventoryRequest;
import com.chuwa.item_service.dto.UpdateItemRequest;
import com.chuwa.item_service.exception.ApiException;
import com.chuwa.item_service.repository.ItemRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ItemServiceTest {

    @Mock
    private ItemRepository itemRepository;

    @InjectMocks
    private ItemService itemService;

    @Test
    void updateItemReplacesEditableCatalogFields() {
        Item item = Item.builder()
                .id("item-1")
                .name("Old Keyboard")
                .unitPrice(new BigDecimal("50.00"))
                .inventory(3)
                .build();

        UpdateItemRequest request = new UpdateItemRequest(
                "Gaming Keyboard",
                new BigDecimal("79.99"),
                List.of("https://example.com/keyboard.jpg"),
                "UPC-KEYBOARD",
                Map.of("category", "gaming"),
                12
        );

        when(itemRepository.findById("item-1")).thenReturn(Optional.of(item));
        when(itemRepository.save(any(Item.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ItemResponse response = itemService.updateItem("item-1", request);

        assertThat(response.getName()).isEqualTo("Gaming Keyboard");
        assertThat(response.getUnitPrice()).isEqualByComparingTo("79.99");
        assertThat(response.getInventory()).isEqualTo(12);
        assertThat(response.getMetadata()).containsEntry("category", "gaming");
        verify(itemRepository).save(item);
    }

    @Test
    void updateInventoryChangesOnlyInventory() {
        Item item = Item.builder()
                .id("item-1")
                .name("Mouse")
                .unitPrice(new BigDecimal("25.00"))
                .inventory(5)
                .build();

        when(itemRepository.findById("item-1")).thenReturn(Optional.of(item));
        when(itemRepository.save(any(Item.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ItemResponse response = itemService.updateInventory("item-1", new UpdateInventoryRequest(9));

        assertThat(response.getName()).isEqualTo("Mouse");
        assertThat(response.getInventory()).isEqualTo(9);
        verify(itemRepository).save(item);
    }

    @Test
    void getItemByIdThrowsNotFoundForMissingItem() {
        when(itemRepository.findById("missing")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> itemService.getItemById("missing"))
                .isInstanceOf(ApiException.class)
                .hasMessage("Item not found")
                .extracting("status")
                .isEqualTo(HttpStatus.NOT_FOUND);
    }
}
