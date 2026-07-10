import { nanoid } from "nanoid";
import type { CreateUserInput, UserRecord, UserRepository } from "./userRepository.js";

export class InMemoryUserRepository implements UserRepository {
  private users = new Map<string, UserRecord>();

  async create(input: CreateUserInput): Promise<UserRecord> {
    const now = new Date();
    const user: UserRecord = {
      id: nanoid(),
      email: input.email.toLowerCase(),
      passwordHash: input.passwordHash,
      firstName: input.firstName ?? null,
      lastName: input.lastName ?? null,
      referralCode: input.referralCode,
      biometricEnabled: false,
      mfaEnabled: false,
      createdAt: now,
      updatedAt: now
    };
    this.users.set(user.id, user);
    return user;
  }

  async findByEmail(email: string): Promise<UserRecord | null> {
    const normalized = email.toLowerCase();
    return [...this.users.values()].find((user) => user.email === normalized) ?? null;
  }

  async findById(id: string): Promise<UserRecord | null> {
    return this.users.get(id) ?? null;
  }

  async findByReferralCode(code: string): Promise<UserRecord | null> {
    return [...this.users.values()].find((user) => user.referralCode === code) ?? null;
  }
}
