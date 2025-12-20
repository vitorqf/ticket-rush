import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { ReserveEventDto } from './dto/reserve-event';
import { EventsService } from './events.service';

@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @ApiBearerAuth()
  @Post('/reserve')
  async reserveEvent(@Body() reserveEventDto: ReserveEventDto) {
    return await this.eventsService.reserveSeat(reserveEventDto);
  }

  @ApiBearerAuth()
  @Get()
  async findAll() {
    return await this.eventsService.findAll();
  }
}
