import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { InMemoryUserRepository } from "../src/repositories/inMemoryUserRepository.js";

function testApp() {
  return createApp(new InMemoryUserRepository());
}

describe("auth routes", () => {
  it("signs up a user and returns a JWT", async () => {
    const app = testApp();

    const response = await request(app)
      .post("/auth/signup")
      .send({
        email: "sam@example.com",
        password: "correct-horse",
        firstName: "Sam"
      })
      .expect(201);

    expect(response.body.accessToken).toEqual(expect.any(String));
    expect(response.body.user.email).toBe("sam@example.com");
    expect(response.body.user.referralCode).toEqual(expect.any(String));
    expect(response.body.user.passwordHash).toBeUndefined();
  });

  it("rejects duplicate signup", async () => {
    const app = testApp();

    await request(app)
      .post("/auth/signup")
      .send({ email: "sam@example.com", password: "correct-horse" })
      .expect(201);

    const response = await request(app)
      .post("/auth/signup")
      .send({ email: "sam@example.com", password: "correct-horse" })
      .expect(409);

    expect(response.body.error).toBe("EmailAlreadyRegistered");
  });

  it("logs in and fetches the current user", async () => {
    const app = testApp();

    await request(app)
      .post("/auth/signup")
      .send({ email: "sam@example.com", password: "correct-horse" })
      .expect(201);

    const login = await request(app)
      .post("/auth/login")
      .send({ email: "sam@example.com", password: "correct-horse" })
      .expect(200);

    const me = await request(app)
      .get("/auth/me")
      .set("Authorization", `Bearer ${login.body.accessToken}`)
      .expect(200);

    expect(me.body.user.email).toBe("sam@example.com");
  });

  it("rejects an invalid password", async () => {
    const app = testApp();

    await request(app)
      .post("/auth/signup")
      .send({ email: "sam@example.com", password: "correct-horse" })
      .expect(201);

    const response = await request(app)
      .post("/auth/login")
      .send({ email: "sam@example.com", password: "wrong-password" })
      .expect(401);

    expect(response.body.error).toBe("InvalidCredentials");
  });
});
