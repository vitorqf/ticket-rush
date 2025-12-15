import { Body, Controller, Post } from '@nestjs/common';
import { ReserveEventDto } from './dto/reserve-event';
import { EventsService } from './events.service';

@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Post('/seed')
  async seedEvent() {
    return await this.eventsService.createSeedEvent();
  }

  @Post('/reserve')
  async reserveEvent(@Body() reserveEventDto: ReserveEventDto) {
    return await this.eventsService.reserveSeat(reserveEventDto);
  }
}
