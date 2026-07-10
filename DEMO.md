# Chuwa Shop Demo Guide

## Prerequisites

Create a local `.env` file:

```bash
cp .env.example .env
```

Set:

```bash
GEMINI_API_KEY=your-real-gemini-api-key
GEMINI_MODEL=gemini-2.5-flash
```

Docker must be running.

## Start the Full Demo

```bash
./start-all.sh
```

Open:

```text
http://localhost:5173
```

The startup script runs the infrastructure, backend services, frontend, Kafka topics, Cassandra keyspace, MySQL databases, and demo item seed.

## Service Ports

| Service | Port |
| --- | --- |
| account-service | 8081 |
| item-service | 8082 |
| order-service | 8083 |
| payment-service | 8084 |
| ai-assistant-service | 8085 |
| frontend | 5173 |

## Demo Script

### 1. Account

1. Click account/login in the top-right.
2. Register a new account.
3. Log in.
4. Open the account menu and show profile details.
5. Optionally edit name, email, address, or payment method.

### 2. Browse Products

1. Go to `Browse`.
2. Show the product grid and images.
3. Use search for terms like:
   - `gaming`
   - `audio`
   - `travel`
   - `coffee`
4. Click `Details` on a product.
5. Click `Select`.

### 3. Checkout

1. The floating checkout panel opens.
2. Choose quantity.
3. Click `Create order`.
4. Confirm that the app switches to `Review Orders`.

### 4. Order Update and Cancel

1. In `Order management`, change the quantity while the order is `CREATED`.
2. Click `Update order`.
3. Confirm the total updates.
4. Click `Cancel order`.
5. Confirm the action in the modal.
6. Show:
   - order becomes `CANCELLED`
   - payment becomes `CANCELLED`
   - order history shows `Payment CANCELLED`

### 5. Payment

1. Go back to `Browse`.
2. Select another product.
3. Create another order.
4. Choose payment method.
5. Click `Pay order`.
6. Confirm the action in the modal.
7. Wait for order status to become `PAID`.

### 6. Refund

1. On a paid order, click `Refund`.
2. Confirm the action in the modal.
3. Wait for:
   - payment becomes `REFUNDED`
   - order becomes `REFUNDED`
   - inventory is restored

### 7. Order History

1. Show `Recent orders`.
2. Click older orders.
3. Confirm the current order/payment panel updates.

### 8. AI Assistant

Open `Ask AI assistant` and try:

- `What products are available?`
- `Recommend a product for gaming`
- `How do I checkout and pay?`
- `How does inventory work?`

## Admin Demo Tools

Open `Admin Tools` from the left navigation bottom.

Use it to:

- create new item
- edit item details
- update inventory
- lookup/update/refund payment for demo/debug purposes

The UI labels this as admin-only demo functionality.

## Test Commands

Frontend:

```bash
cd frontend
npm run build
```

Backend:

```bash
cd account-service && ./mvnw test
cd item-service && ./mvnw test
cd order-service && ./mvnw test
cd payment-service && ./mvnw test
cd ai-assistant-service && ./mvnw test
```

JaCoCo reports are generated at:

```text
target/site/jacoco/index.html
```

Service-layer coverage after the latest run:

| Service | Service class | Coverage |
| --- | --- | --- |
| account-service | AccountService | 47.1% |
| item-service | ItemService | 66.2% |
| order-service | OrderService | 52.9% |
| payment-service | PaymentService | 53.4% |
| ai-assistant-service | AssistantService | 86.8% |

## Troubleshooting

### Products are missing

Run:

```bash
./scripts/seed-demo-items.sh
```

Make sure item-service is running on port `8082`.

### Cancelled order still briefly shows payment pending

Order cancellation is event-driven:

```text
ORDER_CANCELLED -> Kafka -> payment-service -> Payment CANCELLED
```

The frontend polls after cancellation and also normalizes cancelled orders so users do not see stale pending payment state.

### AI assistant unavailable

Check:

```bash
cat logs/ai-assistant-service.log
```

Common cause: missing or invalid `GEMINI_API_KEY`.
