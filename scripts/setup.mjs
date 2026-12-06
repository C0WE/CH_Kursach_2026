import { generateKeyPairSync, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
mkdirSync('secrets', { recursive: true });
if (!existsSync('secrets/jwt_private.pem') && !existsSync('secrets/jwt_public.pem')) {
  const keys = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  writeFileSync('secrets/jwt_private.pem', keys.privateKey, { mode: 0o600 });
  writeFileSync('secrets/jwt_public.pem', keys.publicKey);
} else if (!existsSync('secrets/jwt_private.pem') || !existsSync('secrets/jwt_public.pem')) {
  throw new Error('Неполная пара ключей: восстановите отсутствующий файл из резервной копии.');
}
if (!existsSync('.env')) {
  const secret = () => randomBytes(24).toString('hex');
  writeFileSync(
    '.env',
    `POSTGRES_ADMIN_PASSWORD=${secret()}\nAUTH_DB_PASSWORD=${secret()}\nCAMPAIGN_DB_PASSWORD=${secret()}\nDONATION_DB_PASSWORD=${secret()}\nINTERNAL_SERVICE_TOKEN=${secret()}\nADMIN_EMAIL=admin@charityhub.local\nADMIN_PASSWORD=${secret()}\nDEMO_PAYMENTS_ENABLED=true\n`,
    { mode: 0o600 },
  );
}
console.log('Окружение готово. Пароль администратора находится в .env (ADMIN_PASSWORD).');
