# Personal Finance Mobile App

Monorepo scaffold for a dark-theme personal finance app with budgeting, savings goals, Plaid-linked transaction tracking, and a referral rewards ledger.

## Stack

- `apps/mobile`: React Native with Expo, TypeScript, React Navigation
- `apps/api`: Node.js, Express, TypeScript, Prisma
- `packages/shared`: shared Zod schemas and TypeScript types
- Local infra: PostgreSQL and Redis through Docker Compose
- Auth: JWT sessions, bcrypt password hashing, MFA stub, and mobile biometric support placeholder
- Bank data: Plaid sandbox structure only. Do not build custom bank scraping.

## Important Assumptions

- Money movement is intentionally out of scope. Savings goal round-ups and referral rewards are tracked/displayed only. Any future transfer, ACH, payout, or round-up movement must be implemented with a licensed banking partner, sponsor bank, or regulated banking platform.
- Raw bank credentials are never collected or stored. Plaid Link is the only bank connection path.
- Plaid access tokens are encrypted before persistence using AES-256-GCM with `ENCRYPTION_KEY`. Use a managed KMS envelope-encryption flow in production instead of a raw app-level key.
- Financial fields assume TLS in transit and encryption at rest at the database/storage layer.
- MFA, email, SMS, password reset delivery, and push notifications are scaffolded as stubs for now.

## Repo Layout

```text
apps/
  api/
    prisma/schema.prisma
    src/
    tests/
  mobile/
    src/
packages/
  shared/
```

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Create API environment file:

```bash
cp apps/api/.env.example apps/api/.env
```

Set at minimum:

```text
JWT_SECRET=replace-with-a-long-random-secret
DATABASE_URL=postgresql://invest:invest@localhost:5432/invest?schema=public
ENCRYPTION_KEY=<32-byte-base64-key>
```

Generate a development encryption key with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

3. Start local infrastructure:

```bash
docker compose up -d postgres redis
```

4. Generate Prisma client and run migrations:

```bash
npm run prisma:generate
npm run prisma:migrate
```

5. Start the API:

```bash
npm run dev:api
```

The API listens on `http://localhost:4000`.

6. Start the mobile app:

```bash
npm run dev:mobile
```

Expo will provide iOS, Android, and web launch options.

For a physical device, set `EXPO_PUBLIC_API_URL` to a LAN-reachable API URL before starting Expo:

```bash
EXPO_PUBLIC_API_URL=http://192.168.1.50:4000 npm run dev:mobile
```

## Plaid Sandbox Setup

1. Create a Plaid developer account at `https://dashboard.plaid.com/signup`.
2. In the Plaid dashboard, use Sandbox mode and copy `PLAID_CLIENT_ID` and `PLAID_SECRET`.
3. Add these values to `apps/api/.env`:

```text
PLAID_CLIENT_ID=your-client-id
PLAID_SECRET=your-sandbox-secret
PLAID_ENV=sandbox
PLAID_PRODUCTS=transactions
PLAID_COUNTRY_CODES=US
PLAID_WEBHOOK_URL=https://your-ngrok-or-tunnel-url/plaid/webhook
```

4. If developing webhooks locally, expose the API with a tunnel such as ngrok:

```bash
ngrok http 4000
```

Set `PLAID_WEBHOOK_URL` to the generated HTTPS URL plus `/plaid/webhook`.

5. In the mobile app, sign up or log in, then tap `Connect a bank` from Dashboard or Profile. Use a Plaid sandbox institution such as `First Platypus Bank`.

Plaid sandbox credentials:

```text
username: user_good
password: pass_good
```

6. On Link success, the app sends the `public_token` to `POST /plaid/exchange-token`. The API exchanges it for a Plaid access token, encrypts it into `BankAccount.encryptedAccessToken`, stores accounts and balances, and runs an initial `/transactions/sync`.

7. To simulate webhooks in sandbox, use Plaid's dashboard webhook tools or call the sandbox webhook endpoint from a script after obtaining an access token. The app also has a fallback scheduled sync every 30 minutes and a manual sync through pull-to-refresh:

```bash
curl -X POST http://localhost:4000/plaid/webhook \
  -H "Content-Type: application/json" \
  -d '{"webhook_type":"TRANSACTIONS","webhook_code":"SYNC_UPDATES_AVAILABLE","item_id":"<plaid_item_id>","new_transactions":1}'
```

Duplicate webhook payloads are tracked in `PlaidWebhookEvent` and handled idempotently.

## API Endpoints In This Scaffold

- `GET /health`
- `POST /auth/signup`
- `POST /auth/login`
- `GET /auth/me`
- `POST /auth/password-reset/request`
- `POST /auth/password-reset/confirm`
- `POST /auth/mfa/request`
- `POST /plaid/link-token`
- `POST /plaid/exchange-token`
- `POST /plaid/sync`
- `POST /plaid/webhook`
- `GET /finance/accounts`
- `GET /finance/categories`
- `GET /finance/transactions`
- `PATCH /finance/transactions/:id/category`
- `GET /finance/dashboard`
- `GET /referrals/me`

## Tests

Run all workspace tests:

```bash
npm test
```

Run only API tests:

```bash
npm run test -w apps/api
```

The auth tests cover signup, duplicate signup rejection, login, authenticated `me`, and invalid password handling.

The finance tests cover Plaid public-token exchange, encrypted token storage, initial transaction ingest, duplicate webhook handling, `ITEM_LOGIN_REQUIRED` status mapping, and merchant-based recategorization preferences.

## Design Direction

The mobile shell uses a near-black default theme, gold and green accents, muted red for negative values, large balance numerals, subtle card borders, and generous spacing. Tokens live in `apps/mobile/src/theme/index.ts` so Figma Make or downstream screen work can edit colors, typography, spacing, and radii from one place.
