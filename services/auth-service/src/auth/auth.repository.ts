import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma';
@Injectable()
export class AuthRepository {
  constructor(private readonly db: PrismaService) {}
  create(args: Prisma.UserCreateArgs) {
    return this.db.user.create(args);
  }
  findUnique(args: Prisma.UserFindUniqueArgs) {
    return this.db.user.findUnique(args);
  }
  profile(id: string) {
    return this.db.user.findUnique({
      where: { id },
      select: { id: true, name: true, email: true, role: true },
    });
  }
}
