import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  ValidationPipe,
} from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { verify } from 'jsonwebtoken';
import type { Request } from 'express';

export type Actor = { sub: string; role: 'user' | 'admin' };
export type AuthRequest = Request & { actor?: Actor };
let publicKey: string;
export function actor(req: AuthRequest, required = true): Actor | undefined {
  const header = req.headers.authorization;
  if (!header && !required) return undefined;
  try {
    if (!header?.startsWith('Bearer ')) throw new Error();
    publicKey ??= readFileSync(process.env.JWT_PUBLIC_KEY_PATH!, 'utf8');
    const claims = verify(header.slice(7), publicKey, {
      algorithms: ['RS256'],
      issuer: process.env.JWT_ISSUER,
      audience: process.env.JWT_AUDIENCE,
    });
    if (typeof claims === 'string' || !claims.sub || !['user', 'admin'].includes(claims.role))
      throw new Error();
    return { sub: claims.sub, role: claims.role };
  } catch {
    throw new UnauthorizedException({ code: 'INVALID_TOKEN', message: 'Войдите в аккаунт заново' });
  }
}
@Injectable()
export class JwtGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<AuthRequest>();
    req.actor = actor(req);
    return true;
  }
}
export function fail(status: number, code: string, message: string): never {
  throw new HttpException({ code, message }, status);
}
@Catch()
export class ErrorFilter implements ExceptionFilter {
  catch(error: any, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse();
    const status = error instanceof HttpException ? error.getStatus() : 500;
    const body: any = error instanceof HttpException ? error.getResponse() : {};
    res.status(status).json({
      statusCode: status,
      code: body.code || (status === 400 ? 'VALIDATION_ERROR' : `HTTP_${status}`),
      message: body.message || (typeof body === 'string' ? body : 'Внутренняя ошибка сервера'),
    });
  }
}
export async function bootstrap(module: any, name: string) {
  for (const key of ['DATABASE_URL', 'JWT_PUBLIC_KEY_PATH', 'JWT_ISSUER', 'JWT_AUDIENCE'])
    if (!process.env[key]) throw new Error(`Missing ${key}`);
  const app = await NestFactory.create(module);
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  app.useGlobalFilters(new ErrorFilter());
  app.use((req: any, res: any, next: any) => {
    const requestId = randomUUID(),
      started = Date.now();
    res.setHeader('X-Request-Id', requestId);
    res.on('finish', () =>
      console.log(
        JSON.stringify({
          requestId,
          method: req.method,
          path: req.path,
          status: res.statusCode,
          durationMs: Date.now() - started,
        }),
      ),
    );
    next();
  });
  const config = new DocumentBuilder().setTitle(name).setVersion('1.0').addBearerAuth().build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document);
  app.enableShutdownHooks();
  await app.listen(Number(process.env.PORT || 3000), '0.0.0.0');
}
