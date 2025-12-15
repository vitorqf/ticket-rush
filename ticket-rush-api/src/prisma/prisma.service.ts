import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient {
  constructor(private configService: ConfigService) {
    const dbUrl = configService.get<string>('db.url');
    const adapter = new PrismaPg({
      connectionString: dbUrl,
    });
    super({ adapter });
  }
}
