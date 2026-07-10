# Chuwa Online Shopping Microservices Project

## Project Goal

This project implements an online shopping website using microservice architecture.

The system supports:

- Account creation and login
- Item browsing and item selection
- One-item checkout flow aligned with the backend MVP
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

Responsible for pending payment creation, payment submission, payment update, refund/reversal, payment lookup, and payment event publishing.

Database: MySQL

The Payment Service publishes payment result events to Kafka.

### AI Assistant Service

Responsible for shopping-related chatbot interactions.

It can answer item questions, help users find products, explain product details, and assist with checkout/order questions.

Technology: Spring AI

### Frontend

A React + Vite UI for class demo purposes.

It demonstrates:

- Account creation and login
- Item browsing
- One-item checkout
- Order update/cancel/history flow
- Payment pay/refund flow
- AI chatbot interaction
- Admin demo tools for catalog setup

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
3. Payment Service consumes the order event and creates a `PENDING` payment
4. User submits payment
5. Payment Service publishes `PAYMENT_SUCCESS`
6. Order Service consumes payment result event
7. Order status changes to `PAID`
8. If user refunds, Payment Service publishes `PAYMENT_REFUNDED`
9. Order Service marks the order `REFUNDED` and restores inventory

Cancellation flow:

1. User cancels a `CREATED` order
2. Order Service restores reserved inventory
3. Order Service publishes `ORDER_CANCELLED`
4. Payment Service consumes the event
5. Payment Service marks the pending payment `CANCELLED`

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

After `item-service` starts, `start-all.sh` also runs:

```bash
./scripts/seed-demo-items.sh
```

This idempotently seeds demo catalog items into MongoDB. It checks each product by UPC before inserting, so repeated starts do not create duplicate demo products.

Stop everything:

```bash
./stop-all.sh
```

## Main User Flow

1. User creates an account
2. User logs in and receives a JWT token
3. User browses items
4. User selects an item
5. Checkout opens as a floating panel
6. User chooses quantity and creates an order
7. User can update quantity or cancel before payment
8. User submits payment
9. Payment result is published through Kafka
10. Order status becomes `PAID`
11. User can refund a paid order
12. User can review order history and chat with the shopping assistant

## Demo Catalog

The demo seed script creates 12 products with image URLs that render in the frontend:

- Mechanical Keyboard
- Wireless Gaming Mouse
- Ultrabook Laptop 14-inch
- Noise Cancelling Headphones
- 27-inch 4K Monitor
- Fitness Smartwatch
- Portable Bluetooth Speaker
- Pour Over Coffee Set
- Travel Laptop Backpack
- Minimal LED Desk Lamp
- Lightweight Running Shoes
- Insulated Water Bottle

You can rerun the seed manually after item-service is running:

```bash
./scripts/seed-demo-items.sh
```

## Tests

Run frontend build:

```bash
cd frontend
npm run build
```

Run backend unit tests:

```bash
cd account-service && ./mvnw test
cd item-service && ./mvnw test
cd order-service && ./mvnw test
cd payment-service && ./mvnw test
cd ai-assistant-service && ./mvnw test
```

Each backend service uses JaCoCo. After running tests, open:

```text
target/site/jacoco/index.html
```

Current service-layer instruction coverage:

| Service | Service class | Coverage |
| --- | --- | --- |
| account-service | AccountService | 47.1% |
| item-service | ItemService | 66.2% |
| order-service | OrderService | 52.9% |
| payment-service | PaymentService | 53.4% |
| ai-assistant-service | AssistantService | 86.8% |

The tests focus on service-level business behavior with mocked repositories, clients, and Kafka producers/consumers. This keeps the tests fast and avoids requiring MySQL, MongoDB, Cassandra, Kafka, or Gemini to be running for unit tests.

Important covered flows include:

- account email/password/profile update
- item update and inventory update
- order create/update/cancel inventory consistency
- payment pending/success/cancel/refund state transitions
- Kafka consumer routing for order cancellation and payment refund
- assistant health/chat controller behavior

## Notes for Demo

- The backend supports one item per order with quantity. The frontend intentionally uses a selected-item checkout flow instead of a multi-item cart.
- Payment creation is asynchronous: `ORDER_CREATED` creates a `PENDING` payment through Kafka.
- Order cancellation is asynchronous for payment status: `ORDER_CANCELLED` changes pending payment to `CANCELLED` through Kafka.
- Refund is asynchronous for order status: `PAYMENT_REFUNDED` changes order to `REFUNDED` and restores inventory through Kafka.
