import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiBody, ApiResponse } from '@nestjs/swagger';
import { Public } from 'src/common/decorators/public.decorator';
import { AuthService } from './auth.service';
import { SignInDto, SignInResponseDto } from './dto/signin.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @HttpCode(HttpStatus.OK)
  @Public()
  @Post('login')
  @ApiBody({
    type: SignInDto,
    examples: {
      signin: {
        summary: 'Sign in a user',
        description: 'Sign in a user with email and password',
        value: {
          email: 'user@example.com',
          password: 'password123',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Successfully logged in.',
    type: SignInResponseDto,
  })
  signIn(@Body() signInDto: SignInDto) {
    return this.authService.login({
      email: signInDto.email,
      password: signInDto.password,
    });
  }
}
