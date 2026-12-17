# Contributing

## Branches and commits

- `main` is always releasable. Work happens on a branch named for the milestone or change, for example `rebuild/m1-auth`, `fix/invoice-rounding` or `feat/gift-cards`.
- **One logical change per commit.** The subject line is imperative and at most 72 characters (for example `Add readiness endpoint`), followed by a short body explaining why.
- **Pull requests:**
  - Reference the PRD requirement IDs the change covers (for example FR-K02).
  - Describe how it was tested.

## Definition of done

A change is done when all of these hold:

1. `npm run typecheck`, `npm run lint` and `npm test` pass.
2. The API suites pass against a fresh database (`npm run test:api`; see `tests/api/README.md`).
3. A new endpoint or rule has a check in `tests/api` or a unit test. A price change has a pricing-engine unit test.
4. Schema changes come with a migration in `apps/api/prisma/migrations`.
5. No secrets, `.env` files, database dumps or archives are committed.
6. User-facing text is in English.
7. Docs are updated when behaviour or setup changes (README, ARCHITECTURE, `.env.example`).

## Code style

- ESLint (`eslint.config.js`) is the single source of style rules, and warnings are cleaned up as files are touched.
- Prefer small functions and clear names over comments. Comments explain *why*, not *what*.
- **Money:** INR, rounded with the shared helpers. Never compare floats for money; use the rounded values.
