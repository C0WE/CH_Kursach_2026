import { Injectable } from '@nestjs/common';
import { hash, compare } from 'bcryptjs';
import { sign } from 'jsonwebtoken';
import { readFileSync } from 'node:fs';
import { AuthRepository } from './auth.repository';
import { LoginDto, RegisterDto } from './dto';
import { fail } from '../common';

@Injectable()
export class AuthService {
  constructor(private readonly db: AuthRepository) {}
  async register(dto: RegisterDto) {
    try {
      const user = await this.db.create({
        data: {
          name: dto.name.trim(),
          email: dto.email,
          passwordHash: await hash(dto.password, 12),
        },
      });
      return { id: user.id, name: user.name, email: user.email, role: user.role };
    } catch (e: any) {
      if (e.code === 'P2002') fail(409, 'EMAIL_EXISTS', 'Этот email уже зарегистрирован');
      throw e;
    }
  }
  async login(dto: LoginDto) {
    const user = await this.db.findUnique({ where: { email: dto.email } });
    if (!user || !(await compare(dto.password, user.passwordHash)))
      fail(401, 'INVALID_CREDENTIALS', 'Неверный email или пароль');
    const accessToken = sign(
      { role: user.role },
      readFileSync(process.env.AUTH_JWT_PRIVATE_KEY_PATH!, 'utf8'),
      {
        algorithm: 'RS256',
        subject: user.id,
        issuer: process.env.JWT_ISSUER,
        audience: process.env.JWT_AUDIENCE,
        expiresIn: 3600,
      },
    );
    return { accessToken, tokenType: 'Bearer', expiresIn: 3600 };
  }
  async me(id: string) {
    const user = await this.db.profile(id);
    if (!user) fail(401, 'USER_NOT_FOUND', 'Аккаунт не найден');
    return user;
  }
}
