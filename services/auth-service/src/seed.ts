import { PrismaClient } from '@prisma/client';
import { hash } from 'bcryptjs';
async function main() {
  if (
    !process.env.ADMIN_EMAIL ||
    !process.env.ADMIN_PASSWORD ||
    process.env.ADMIN_PASSWORD.length < 12
  )
    throw new Error('Укажите ADMIN_EMAIL и ADMIN_PASSWORD (от 12 символов)');
  const db = new PrismaClient();
  try {
    await db.user.upsert({
      where: { email: process.env.ADMIN_EMAIL.trim().toLowerCase() },
      update: {},
      create: {
        id: '11111111-1111-4111-8111-111111111111',
        name: 'Администратор',
        email: process.env.ADMIN_EMAIL.trim().toLowerCase(),
        passwordHash: await hash(process.env.ADMIN_PASSWORD, 12),
        role: 'admin',
      },
    });
  } finally {
    await db.$disconnect();
  }
}
main().catch(() => {
  console.error('Ошибка создания администратора; проверьте конфигурацию');
  process.exitCode = 1;
});
