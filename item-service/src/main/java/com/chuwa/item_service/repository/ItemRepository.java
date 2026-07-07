package com.chuwa.item_service.repository;

import com.chuwa.item_service.document.Item;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface ItemRepository extends MongoRepository<Item, String> {
}
