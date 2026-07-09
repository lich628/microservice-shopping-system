# Chuwa Online Shopping Microservices Project

## Project Goal

This project implements an online shopping website using microservice architecture.

The system supports:

- Account creation and login
- Item browsing and item selection
- Cart and checkout flow
- Order creation, update, lookup, and cancellation
- Payment submission, update, refund, and lookup
- Kafka-based asynchronous communication
- Shopping assistant AI chatbot
- Docker-based local demo environment

## Architecture Overview

The system contains the following services:

### Account Service

Responsible for user account creation, account update, account lookup, login, and token generation.

Database: MySQL

### Item Service

Responsible for item metadata, item lookup, item pictures, UPC, and inventory lookup/update.

Database: MongoDB

### Order Service

Responsible for order creation, update, cancellation, lookup, and order state management.

Database: Cassandra

The Order Service publishes order events to Kafka.

### Payment Service

Responsible for payment submission, payment update, refund/reversal, payment lookup, and payment event publishing.

Database: MySQL

The Payment Service publishes payment result events to Kafka.

### AI Assistant Service

Responsible for shopping-related chatbot interactions.

It can answer item questions, help users find products, explain product details, and assist with checkout/order questions.

Technology: LangChain / LangGraph + Python or Spring AI

### Frontend

A minimal UI for demo purposes.

It demonstrates:

- Account creation and login
- Item browsing
- Checkout
- Order flow
- Payment flow
- AI chatbot interaction

## Communication

### Synchronous Communication

Services use REST APIs and OpenFeign / RestTemplate for request-response communication.

Examples:

- Frontend calls Account Service for login
- Frontend calls Item Service to browse items
- Order Service calls Item Service to verify item information and inventory
- Payment Service calls Order Service if needed

### Asynchronous Communication

Kafka is used for event-driven communication.

Example flow:

1. Order Service creates an order
2. Order Service publishes `ORDER_CREATED` event to Kafka
3. Payment Service processes payment
4. Payment Service publishes `PAYMENT_SUCCESS` or `PAYMENT_REFUNDED`
5. Order Service consumes payment result event
6. Order status changes to `PAID` or remains `CREATED`

## Databases

- MySQL: Account Service and Payment Service
- MongoDB: Item Service
- Cassandra: Order Service

The local Docker setup creates and verifies the required demo databases:

- `account_db`
- `payment_db`
- `order_keyspace`

`docker/mysql/init/01-create-databases.sql` initializes MySQL databases for fresh volumes. `start-all.sh` also runs an idempotent setup step so existing MySQL volumes are fixed without deleting local data.

## Local Demo Startup

Before starting the full demo, create a local environment file for secrets:

```bash
cp .env.example .env
```

Then edit `.env` and set:

```bash
GEMINI_API_KEY=your-real-gemini-api-key
GEMINI_MODEL=gemini-2.5-flash
```

Do not commit `.env`; it is ignored by Git.

Start everything:

```bash
./start-all.sh
```

The script starts Docker dependencies, verifies infrastructure readiness, creates missing databases/keyspaces/topics, then starts:

- account-service on `8081`
- item-service on `8082`
- order-service on `8083`
- payment-service on `8084`
- ai-assistant-service on `8085`
- frontend on `5173`

Stop everything:

```bash
./stop-all.sh
```

## Main User Flow

1. User creates an account
2. User logs in and receives a JWT token
3. User browses items
4. User selects an item
5. User creates an order
6. User submits payment
7. Payment result is published through Kafka
8. Order status is updated
9. User can update or cancel order
10. User can chat with shopping assistant
