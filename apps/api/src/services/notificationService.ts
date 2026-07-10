export class StubPushNotificationService {
  async send(userId: string, title: string, body: string) {
    return {
      provider: "stub",
      status: "queued",
      userId,
      title,
      body
    };
  }
}
