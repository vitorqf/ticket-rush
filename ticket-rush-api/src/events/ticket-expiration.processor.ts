import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { PrismaService } from 'src/prisma/prisma.service';

@Processor('ticket-expiration')
export class TicketExpirationProcessor extends WorkerHost {
  constructor(private prisma: PrismaService) {
    super();
  }

  async process(job: Job<{ seatId: string; userId: string }>) {
    const { seatId, userId } = job.data;

    const seat = await this.prisma.seat.findUnique({ where: { id: seatId } });

    if (!seat) return;

    if (seat.status === 'SOLD') {
      return;
    }

    if (seat.status === 'HELD' && seat.heldBy === userId) {
      await this.prisma.seat.update({
        where: { id: seatId },
        data: {
          status: 'AVAILABLE',
          heldBy: null,
        },
      });
    }
  }
}
