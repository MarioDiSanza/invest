import type { UserRecord } from "../repositories/userRepository.js";

export function toPublicUser(user: UserRecord) {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    referralCode: user.referralCode,
    biometricEnabled: user.biometricEnabled,
    mfaEnabled: user.mfaEnabled,
    createdAt: user.createdAt.toISOString()
  };
}
