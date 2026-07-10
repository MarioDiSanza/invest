export type MfaChannel = "email" | "sms";

export class StubMfaService {
  async sendOtp(userId: string, channel: MfaChannel) {
    return {
      userId,
      channel,
      provider: "stub",
      deliveryStatus: "queued"
    };
  }

  async verifyOtp(_userId: string, code?: string) {
    return !code || code === "000000";
  }
}
