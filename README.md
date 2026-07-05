# Ticket Rush API

A high-concurrency ticketing engine built with NestJS to withstand the "virtual stampede" of major event sales. It goes beyond simple CRUD and applies layered concurrency-control patterns to guarantee seat-reservation consistency under heavy load, without double-booking.

## Tech Stack

- **Framework:** NestJS (Node.js / TypeScript)
- **Database:** PostgreSQL with Prisma ORM
- **Caching and locking:** Redis (`ioredis`)
- **Queueing:** BullMQ (`@nestjs/bullmq`)
- **Auth:** Passport (JWT + local strategy), bcrypt
- **API docs:** Swagger (`@nestjs/swagger`)
- **Rate limiting:** `@nestjs/throttler`
- **Infrastructure:** Docker Compose

## Architecture and Patterns

The service implements a multi-layered defense strategy against race conditions:

1. **Distributed locking with Redis** — atomic `SET NX EX` locks reject conflicting requests at the cache layer before they reach the database, keeping throughput high under load.
2. **Optimistic Concurrency Control (OCC)** — database-level row versioning guarantees consistency even if the cache layer fails:
   ```sql
   UPDATE Seat
   SET status = 'HELD', version = version + 1
   WHERE id = 'A1' AND version = current_version;
   ```
3. **Transactional Outbox Pattern** — instead of publishing to the queue directly (which could fail after a DB commit), job intents are written to an `Outbox` table in the same transaction as the seat reservation; a relay service then reliably publishes them to BullMQ.
4. **Self-healing reservations** — BullMQ delayed jobs automatically expire holds that aren't confirmed by payment within a time window, returning the seat to the available pool.
5. **Idempotency** — requests carrying an `Idempotency-Key` header are deduplicated; a repeated request with the same key returns the cached response from the original successful execution instead of reprocessing the transaction.
6. **Rate limiting** — `@nestjs/throttler` restricts requests per IP within a time window, rejecting abusive traffic with `429` before it reaches business logic.

### Reservation Flow

![Reservation Flow](./github/chart.png)

## Getting Started

Project root holds `docker-compose.yml` (Postgres/Redis) and the API lives in `ticket-rush-api/`.

```bash
git clone git@github.com:vitorqf/ticket-rush.git
cd ticket-rush
docker-compose up -d
cd ticket-rush-api
yarn install
npx prisma migrate dev
yarn start:dev
```

### Useful scripts (`ticket-rush-api`)

| Command | Purpose |
| --- | --- |
| `yarn start:dev` | Start API in watch mode |
| `yarn build` | Compile with Nest CLI |
| `yarn test` / `yarn test:e2e` | Unit / e2e tests (Jest) |
| `yarn lint` | ESLint with autofix |

## Roadmap

- [ ] Frontend with Next.js and Server-Sent Events (SSE)
- [ ] Payment gateway integration with Stripe Webhooks
