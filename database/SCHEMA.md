# Database schema (Microsoft SQL Server)

Source of truth: `backend/prisma/schema.prisma`

- **users**: accounts + roles + email verification status
- **income**: dated income rows by type/source
- **expenses**: dated expenses by category
- **budgets**: per-user, per-month budget limit
- **investments**: holdings with current vs purchase price
- **goals**: target vs saved amount tracking
- **email_verification_tokens**: hashed verification tokens
- **refresh_tokens**: hashed refresh tokens (rotation + revoke)

