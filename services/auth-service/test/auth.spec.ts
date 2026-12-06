import { AuthRepository } from '../src/auth/auth.repository';
import 'reflect-metadata';
import { AuthService } from '../src/auth/auth.service';
import { hash } from 'bcryptjs';
import { generateKeyPairSync } from 'node:crypto';
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { verify } from 'jsonwebtoken';
describe('Аутентификация', () => {
  const db: any = { user: { create: jest.fn(), findUnique: jest.fn() } };
  const service = new AuthService(new AuthRepository(db));
  test('Повторный email даёт 409', async () => {
    db.user.create.mockRejectedValueOnce({ code: 'P2002' });
    await expect(
      service.register({ name: 'Анна', email: 'anna@example.org', password: 'test-password-123' }),
    ).rejects.toMatchObject({ status: 409 });
  });
  test('Неверный пароль даёт 401', async () => {
    db.user.findUnique.mockResolvedValueOnce({ passwordHash: await hash('correct-password', 4) });
    await expect(
      service.login({ email: 'anna@example.org', password: 'wrong' }),
    ).rejects.toMatchObject({ status: 401 });
  });
  test('Выдаётся RS256 токен с issuer/audience и TTL 1 час', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'charityhub-'));
    const keys = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
      publicKeyEncoding: { type: 'spki', format: 'pem' },
    });
    try {
      const path = join(directory, 'key.pem');
      writeFileSync(path, keys.privateKey);
      process.env.AUTH_JWT_PRIVATE_KEY_PATH = path;
      process.env.JWT_ISSUER = 'test-auth';
      process.env.JWT_AUDIENCE = 'test-api';
      db.user.findUnique.mockResolvedValueOnce({
        id: 'user-id',
        role: 'user',
        passwordHash: await hash('correct-password', 4),
      });
      const result = await service.login({ email: 'a@example.org', password: 'correct-password' });
      const claims: any = verify(result.accessToken, keys.publicKey, {
        algorithms: ['RS256'],
        issuer: 'test-auth',
        audience: 'test-api',
      });
      expect(claims.sub).toBe('user-id');
      expect(claims.exp - claims.iat).toBe(3600);
      expect(() => verify(result.accessToken, keys.publicKey, { algorithms: ['HS256'] })).toThrow();
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});
