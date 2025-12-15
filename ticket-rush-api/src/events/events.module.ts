import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';
import { OutboxRelayService } from './outbox-relay.service';
import { TicketExpirationProcessor } from './ticket-expiration.processor';

@Module({
  imports: [
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST || 'localhost',
        port: 6379,
      },
    }),
    BullModule.registerQueue({
      name: 'ticket-expiration',
    }),
  ],
  controllers: [EventsController],
  providers: [EventsService, TicketExpirationProcessor, OutboxRelayService],
})
export class EventsModule {}
