export class JwtPayloadDto {
  sub: string;
  email: string;
  role: 'USER' | 'ADMIN';
}
