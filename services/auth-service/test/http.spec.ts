import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { sign } from 'jsonwebtoken';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma';
import { ErrorFilter } from '../src/common';
import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { writeFileSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
describe('HTTP-контракт Auth', () => {
  let app: INestApplication;
  const keyPath = join(tmpdir(), `charityhub-public-${randomUUID()}.pem`);
  const keys = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  beforeAll(async () => {
    writeFileSync(keyPath, keys.publicKey);
    process.env.JWT_PUBLIC_KEY_PATH = keyPath;
    process.env.JWT_ISSUER = 'test-auth';
    process.env.JWT_AUDIENCE = 'test-api';
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({
        user: {
          create: jest.fn(),
          findUnique: jest.fn().mockResolvedValue({
            id: 'test-user',
            name: 'Тест',
            email: 'test@example.org',
            role: 'user',
          }),
        },
      })
      .compile();
    app = module.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    app.useGlobalFilters(new ErrorFilter());
    await app.init();
  });
  afterAll(async () => {
    await app.close();
    unlinkSync(keyPath);
  });
  test('Профиль без JWT возвращает единый JSON 401', async () => {
    const response = await request(app.getHttpServer()).get('/api/auth/me').expect(401);
    expect(response.body).toMatchObject({ statusCode: 401, code: 'INVALID_TOKEN' });
  });
  test('Самоподписанный HS256 не проходит RS256 guard', async () => {
    const token = sign({ sub: 'forged', role: 'admin' }, 'attacker-secret');
    await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(401);
  });
  test('Корректный RS256 JWT проходит локальную проверку', async () => {
    const token = sign({ role: 'user' }, keys.privateKey, {
      algorithm: 'RS256',
      subject: 'test-user',
      issuer: 'test-auth',
      audience: 'test-api',
      expiresIn: 3600,
    });
    const response = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(response.body.email).toBe('test@example.org');
  });
  test('Истёкший RS256 JWT отвергается', async () => {
    const token = sign({ role: 'user' }, keys.privateKey, {
      algorithm: 'RS256',
      subject: 'test-user',
      issuer: 'test-auth',
      audience: 'test-api',
      expiresIn: -1,
    });
    await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(401);
  });
  test('Нельзя назначить admin при регистрации', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Test',
        email: 'test@example.org',
        password: 'test-password-123',
        role: 'admin',
      })
      .expect(400);
  });
  test('Короткий пароль отклоняется до БД', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ name: 'Test', email: 'test@example.org', password: 'short' })
      .expect(400);
  });
});
