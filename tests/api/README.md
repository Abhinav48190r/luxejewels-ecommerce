# QA — API test suites

Black-box tests that drive the running API the way the storefront and admin panel do:
catalogue and live pricing, cart, guest and quick checkout, orders, payments (Razorpay test
mode), refunds, admin orders/settings/staff, gift mode, price alerts, stock import/export,
photo reviews, password reset, cookie sessions and a security pass (auth, IDOR, CSRF, CORS,
injection, uploads, rate limits).

They create users, orders and other records, so **run them against a test database only.**

## Run locally

```bash
# 1. a fresh database (any PostgreSQL)
cd apps/api
DATABASE_URL=postgresql://user:pass@localhost:5432/luxe_test npx prisma migrate deploy
DATABASE_URL=... node prisma/seed.js
DATABASE_URL=... node scripts/seedCatalog.js --reset
DATABASE_URL=... node scripts/seedDemoUsers.js

# 2. the API on that database
DATABASE_URL=... JWT_SECRET=<48+ random chars> RATE_LIMIT_MAX=100000 RAZORPAY_WEBHOOK_SECRET=qa-webhook-secret node src/server.js

# 3. the suites (from the repo root)
node tests/api/run.mjs                # everything whose needs are met
node tests/api/run.mjs e2e security   # just these
```

## Settings (environment variables)

| Variable | Default | Used for |
| --- | --- | --- |
| `QA_API` | `http://127.0.0.1:5000/api` | API under test |
| `QA_WEB` | — | storefront URL; enables the client-route checks |
| `QA_ADMIN_EMAIL` / `QA_ADMIN_PASSWORD` | demo admin | admin login (see `apps/api/scripts/seedDemoUsers.js`) |
| `QA_CUSTOMER_EMAIL` / `QA_CUSTOMER_PASSWORD` | demo customer | customer login |
| `RAZORPAY_KEY_SECRET` or `PAYMENT_SECRET` | — | the API's Razorpay **test** secret; needed by payment suites |
| `QA_CLOUDINARY=1` | off | photo-upload suites (the API needs Cloudinary keys) |
| `QA_SERVER_LOG` | — | path of the API's log; the password-reset suite reads the test-inbox link from it |

A suite whose needs aren't met is reported as **SKIP**, not as a failure.
`node tests/api/run.mjs` exits with code 1 if any check fails and writes `tests/api/results.json`.

## CI

`.github/workflows/ci.yml` builds the client, runs the server unit tests and then runs these
suites against a brand-new PostgreSQL on every push and pull request. Add the repository
secrets `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` (test mode) and `CLOUDINARY_*` to include the
payment and upload suites.
