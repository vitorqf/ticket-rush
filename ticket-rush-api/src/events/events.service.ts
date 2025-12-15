import { ConflictException, Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OutboxStatus, SeatStatus } from '@prisma/client';
import Redis from 'ioredis';
import { PrismaService } from '../prisma/prisma.service';
import { ReserveEventDto } from './dto/reserve-event';

@Injectable()
export class EventsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    @Inject('REDIS_CLIENT') private readonly redis: Redis,
  ) {}

  async createSeedEvent() {
    return this.prisma.event.create({
      data: {
        name: 'Taylor Swift Show',
        date: new Date(),
        seats: {
          createMany: {
            data: [
              { row: 'A', number: 1, price: 10000 },
              { row: 'A', number: 2, price: 10000 },
              { row: 'A', number: 3, price: 10000 },
            ],
          },
        },
      },
    });
  }

  async reserveSeat({ seatId, userId }: ReserveEventDto) {
    const lockKey = `lock:seat:${seatId}`;
    const timeToLive = this.configService.get<number>('delayInSeconds') || 300;
    const jobName =
      this.configService.get<string>('queue.name') || 'expire-seat';

    const acquiredLock = await this.redis.set(
      lockKey,
      userId,
      'EX',
      timeToLive,
      'NX',
    );

    if (!acquiredLock) {
      throw new ConflictException(
        'This seat has been reserved by another user.',
      );
    }

    try {
      await this.prisma.$transaction(async (tx) => {
        const currentSeat = await tx.seat.findUnique({ where: { id: seatId } });
        if (!currentSeat || currentSeat.status !== SeatStatus.AVAILABLE) {
          throw new ConflictException('Seat is not available.');
        }

        const updateResult = await tx.seat.updateMany({
          where: {
            id: seatId,
            version: currentSeat.version,
            status: SeatStatus.AVAILABLE,
          },
          data: {
            status: SeatStatus.HELD,
            heldBy: userId,
            version: { increment: 1 },
          },
        });

        if (updateResult.count === 0)
          throw new ConflictException('Seat is already reserved.');

        await tx.outbox.create({
          data: {
            type: jobName,
            payload: { seatId, userId },
            status: OutboxStatus.PENDING,
          },
        });
      });
      return {
        message: `Seat reserved successfully. You have ${timeToLive / 60} minutes to complete the purchase.`,
        expiresIn: timeToLive,
      };
    } catch (error) {
      await this.redis.del(lockKey);
      throw error;
    }
  }
}
