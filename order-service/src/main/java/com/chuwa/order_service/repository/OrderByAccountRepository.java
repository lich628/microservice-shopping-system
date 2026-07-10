package com.chuwa.order_service.repository;

import com.chuwa.order_service.entity.OrderByAccount;
import com.chuwa.order_service.entity.OrderByAccountKey;
import org.springframework.data.cassandra.repository.CassandraRepository;
import org.springframework.data.cassandra.repository.Query;

import java.util.List;

public interface OrderByAccountRepository extends CassandraRepository<OrderByAccount, OrderByAccountKey> {

    @Query("SELECT * FROM orders_by_account WHERE account_id = ?0 ORDER BY created_at DESC, id DESC")
    List<OrderByAccount> findByKeyAccountId(Long accountId);
}
