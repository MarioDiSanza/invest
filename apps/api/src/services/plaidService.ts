export class PlaidService {
  async createLinkToken(userId: string) {
    return {
      linkToken: `link-sandbox-${userId}`,
      expiration: new Date(Date.now() + 30 * 60 * 1000).toISOString()
    };
  }

  async exchangePublicToken(publicToken: string) {
    return {
      itemId: `sandbox-item-${Date.now()}`,
      // Never log or expose this. Persist only after application-level encryption.
      accessToken: `sandbox-access-token-for-${publicToken}`
    };
  }

  async handleWebhook(payload: unknown) {
    return {
      received: true,
      payload
    };
  }
}
