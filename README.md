# Ticket Rush API 🎟️

> A high-performance, high-concurrency ticketing engine built to withstand the "virtual stampede" of major event sales.

## 🚀 Overview

Ticket Rush is a backend system designed to solve the classic **double booking** problem in distributed systems. It goes beyond simple CRUD operations and applies robust engineering patterns to guarantee data consistency under heavy load.

The goal is not only to sell tickets, but to ensure **atomic consistency** and **fault tolerance** when thousands of users compete for the same seat at the same time.

## 🛠️ Tech Stack

- **Framework:** NestJS (Node.js / TypeScript)
- **Database:** PostgreSQL with Prisma ORM
- **Caching and Locking:** Redis
- **Queueing:** BullMQ
- **Infrastructure:** Docker and Docker Compose

## 🏛️ Architecture and Patterns

This project implements a multi-layered defense strategy against race conditions.

### 1. Distributed Locking with Redis ⚡

The first line of defense. Atomic locks using `SET NX EX` reject conflicting requests at the cache layer before they reach the database, ensuring high throughput under load.

### 2. Optimistic Concurrency Control (OCC) 🛡️

The second line of defense. Uses database-level versioning to guarantee consistency.

```sql
UPDATE Seat
SET status = 'HELD', version = version + 1
WHERE id = 'A1'
  AND version = current_version;
```

Even if the cache layer fails, the database preserves ACID guarantees and prevents overbooking.

### 3. Transactional Outbox Pattern 📬

Solves the dual write problem. Instead of publishing to the message queue directly, which could fail after a database commit, the system stores the job intent in an **Outbox** table within the same transaction as the seat reservation.

A relay service then reliably publishes these jobs to the queue.

### 4. Self-Healing Mechanisms 🏥

Using BullMQ delayed jobs, the system automatically expires reservations if payment is not confirmed within a defined time window, returning the seat to the available pool.

### 5. Idempotency Support 🔄

To prevent duplicate operations in unreliable network conditions (e.g., retries on timeout), the API supports the `Idempotency-Key` header.

- If a request is repeated with the same key, the API returns the cached response from the initial successful execution without reprocessing the transaction.

### 6. Rate Limiting (Throttler) 🛑

To protect against bot attacks and ensure fair usage during high-traffic events, the API implements distributed rate limiting (using `@nestjs/throttler`).

- It restricts the number of requests a single IP can make within a time window (e.g., 10 requests per minute), rejecting abusive traffic with `429 Too Many Requests` before it even reaches the business logic.

## 📐 Reservation Flow

![Reservation Flow](./github/chart.png)

## ⚡ Getting Started

### Clone the Repository

```bash
git clone https://github.com/yourusername/ticket-rush-api.git
docker-compose up --build -d
cd ticket-rush-api
```

### Install Dependencies

```bash
yarn
```

### Run Database Migrations

```bash
npx prisma migrate dev
```

### Start the Server

```bash
yarn start:dev
```

## 🔮 Future Roadmap

- [ ] Frontend with Next.js and Server-Sent Events (SSE)
- [ ] Payment gateway integration with Stripe Webhooks

---

Built with 💜 and vibe coding.
