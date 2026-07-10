export type UserRecord = {
  id: string;
  email: string;
  passwordHash: string;
  firstName: string | null;
  lastName: string | null;
  referralCode: string;
  biometricEnabled: boolean;
  mfaEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export type CreateUserInput = {
  email: string;
  passwordHash: string;
  firstName?: string;
  lastName?: string;
  referralCode: string;
};

export interface UserRepository {
  create(input: CreateUserInput): Promise<UserRecord>;
  findByEmail(email: string): Promise<UserRecord | null>;
  findById(id: string): Promise<UserRecord | null>;
  findByReferralCode(code: string): Promise<UserRecord | null>;
}

const publicUserSelect = {
  id: true,
  email: true,
  passwordHash: true,
  firstName: true,
  lastName: true,
  referralCode: true,
  biometricEnabled: true,
  mfaEnabled: true,
  createdAt: true,
  updatedAt: true
} as const;

export class PrismaUserRepository implements UserRepository {
  async create(input: CreateUserInput): Promise<UserRecord> {
    const { prisma } = await import("../db/prisma.js");
    return prisma.user.create({
      data: input,
      select: publicUserSelect
    });
  }

  async findByEmail(email: string): Promise<UserRecord | null> {
    const { prisma } = await import("../db/prisma.js");
    return prisma.user.findUnique({
      where: { email },
      select: publicUserSelect
    });
  }

  async findById(id: string): Promise<UserRecord | null> {
    const { prisma } = await import("../db/prisma.js");
    return prisma.user.findUnique({
      where: { id },
      select: publicUserSelect
    });
  }

  async findByReferralCode(code: string): Promise<UserRecord | null> {
    const { prisma } = await import("../db/prisma.js");
    return prisma.user.findUnique({
      where: { referralCode: code },
      select: publicUserSelect
    });
  }
}
