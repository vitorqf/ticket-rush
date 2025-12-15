/* eslint-disable @typescript-eslint/no-misused-promises */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import {
  CallHandler,
  ConflictException,
  ExecutionContext,
  Inject,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import Redis from 'ioredis';
import { Observable, of } from 'rxjs';
import { tap } from 'rxjs/operators';

@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  constructor(@Inject('REDIS_CLIENT') private redis: Redis) {}

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<any>> {
    const request = context.switchToHttp().getRequest();
    const method = request.method;
    const idempotencyKey = request.headers['idempotency-key'];

    if (method === 'GET' || !idempotencyKey) return next.handle();

    const redisKey = `idempotency:${idempotencyKey}`;

    const cachedResponse = await this.redis.get(redisKey);
    if (cachedResponse) return of(JSON.parse(cachedResponse));

    const lockKey = `lock:idempotency:${idempotencyKey}`;
    const acquired = await this.redis.set(
      lockKey,
      'processing',
      'EX',
      10,
      'NX',
    );

    if (!acquired)
      throw new ConflictException(
        'Another request is already processing this key.',
      );

    return next.handle().pipe(
      tap(async (response) => {
        await this.redis.set(redisKey, JSON.stringify(response), 'EX', 86400);
        await this.redis.del(lockKey);
      }),
    );
  }
}
