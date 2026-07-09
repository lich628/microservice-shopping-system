# Chuwa Shop frontend

React + Vite storefront for the Chuwa shopping microservices demo.

## Run locally

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies requests to the five backend ports, so the Spring services do not need separate browser CORS configuration during development.

Required services:

- account-service — `8081`
- item-service — `8082`
- order-service — `8083`
- payment-service — `8084`
- ai-assistant-service — `8085`

The databases and Kafka declared in the repository's root `docker-compose.yml` must also be available. Kafka is required for a successful payment to update an order to `PAID`.

Copy `.env.example` to `.env` only if the proxy prefixes need to be changed. For a deployed build, point the `VITE_*_API` values at an API gateway or backend origins that explicitly allow the frontend origin.
