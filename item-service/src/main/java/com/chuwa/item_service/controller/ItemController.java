package com.chuwa.item_service.controller;

import com.chuwa.item_service.dto.CreateItemRequest;
import com.chuwa.item_service.dto.ItemResponse;
import com.chuwa.item_service.dto.UpdateInventoryRequest;
import com.chuwa.item_service.dto.UpdateItemRequest;
import com.chuwa.item_service.service.ItemService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/items")
@RequiredArgsConstructor
public class ItemController {

    private final ItemService itemService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ItemResponse createItem(@Valid @RequestBody CreateItemRequest request) {
        return itemService.createItem(request);
    }

    @GetMapping
    public List<ItemResponse> getAllItems() {
        return itemService.getAllItems();
    }

    @GetMapping("/{id}")
    public ItemResponse getItemById(@PathVariable String id) {
        return itemService.getItemById(id);
    }

    @PutMapping("/{id}")
    public ItemResponse updateItem(
            @PathVariable String id,
            @Valid @RequestBody UpdateItemRequest request
    ) {
        return itemService.updateItem(id, request);
    }

    @PutMapping("/{id}/inventory")
    public ItemResponse updateInventory(
            @PathVariable String id,
            @Valid @RequestBody UpdateInventoryRequest request
    ) {
        return itemService.updateInventory(id, request);
    }
}
