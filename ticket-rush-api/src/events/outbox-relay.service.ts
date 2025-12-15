import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron } from '@nestjs/schedule';
import { OutboxStatus } from '@prisma/client';
import { Queue } from 'bullmq';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class OutboxRelayService {
  private readonly logger = new Logger(OutboxRelayService.name);
  private isProcessing = false;

  constructor(
    private prisma: PrismaService,
    private readonly configService: ConfigService,
    @InjectQueue('ticket-expiration') private expirationQueue: Queue,
  ) {}

  @Cron('*/5 * * * * *')
  async handleOutbox() {
    const jobName = this.configService.get<string>('job.name') || 'expire-seat';

    if (this.isProcessing) return;
    this.isProcessing = true;

    try {
      const messages = await this.prisma.outbox.findMany({
        where: { status: OutboxStatus.PENDING },
        take: 50,
        orderBy: { createdAt: 'asc' },
      });

      if (messages.length === 0) return;

      this.logger.log(
        `📬 Processing ${messages.length} messages from Outbox...`,
      );

      for (const msg of messages) {
        const payload = msg.payload as { seatId: string; userId: string };

        await this.expirationQueue.add(jobName, payload, {
          delay: this.configService.get('delayInMs') || 3000,
        });

        await this.prisma.outbox.update({
          where: { id: msg.id },
          data: {
            status: OutboxStatus.SUCCESS,
            processedAt: new Date(),
          },
        });
      }
    } catch (error) {
      this.logger.error('Outbox Relay Error', error);
    } finally {
      this.isProcessing = false;
    }
  }
}
