import { customAlphabet } from "nanoid";
import type { UserRepository } from "../repositories/userRepository.js";

const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const generate = customAlphabet(alphabet, 8);

export async function generateUniqueReferralCode(users: UserRepository): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = generate();
    const existing = await users.findByReferralCode(code);
    if (!existing) return code;
  }

  return `${generate()}${Date.now().toString(36).toUpperCase()}`;
}
