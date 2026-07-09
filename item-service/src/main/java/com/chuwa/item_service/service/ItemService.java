package com.chuwa.item_service.service;

import com.chuwa.item_service.document.Item;
import com.chuwa.item_service.dto.CreateItemRequest;
import com.chuwa.item_service.dto.ItemResponse;
import com.chuwa.item_service.dto.UpdateInventoryRequest;
import com.chuwa.item_service.dto.UpdateItemRequest;
import com.chuwa.item_service.exception.ApiException;
import com.chuwa.item_service.repository.ItemRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ItemService {

    private final ItemRepository itemRepository;

    public ItemResponse createItem(CreateItemRequest request) {
        Item item = Item.builder()
                .name(request.getName())
                .unitPrice(request.getUnitPrice())
                .pictureUrls(request.getPictureUrls())
                .upc(request.getUpc())
                .metadata(request.getMetadata())
                .inventory(request.getInventory())
                .build();

        Item savedItem = itemRepository.save(item);

        return mapToResponse(savedItem);
    }

    public List<ItemResponse> getAllItems() {
        return itemRepository.findAll()
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    public ItemResponse getItemById(String id) {
        Item item = findItemById(id);

        return mapToResponse(item);
    }

    public ItemResponse updateInventory(String id, UpdateInventoryRequest request) {
        Item item = findItemById(id);

        item.setInventory(request.getInventory());
        Item updatedItem = itemRepository.save(item);

        return mapToResponse(updatedItem);
    }

    public ItemResponse updateItem(String id, UpdateItemRequest request) {
        Item item = findItemById(id);

        item.setName(request.getName());
        item.setUnitPrice(request.getUnitPrice());
        item.setPictureUrls(request.getPictureUrls());
        item.setUpc(request.getUpc());
        item.setMetadata(request.getMetadata());
        item.setInventory(request.getInventory());

        Item updatedItem = itemRepository.save(item);

        return mapToResponse(updatedItem);
    }

    private Item findItemById(String id) {
        return itemRepository.findById(id)
                .orElseThrow(() -> new ApiException("Item not found", HttpStatus.NOT_FOUND));
    }

    private ItemResponse mapToResponse(Item item) {
        return ItemResponse.builder()
                .id(item.getId())
                .name(item.getName())
                .unitPrice(item.getUnitPrice())
                .pictureUrls(item.getPictureUrls())
                .upc(item.getUpc())
                .metadata(item.getMetadata())
                .inventory(item.getInventory())
                .build();
    }
}
