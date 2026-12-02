// src/lib/prisma.ts throws when DATABASE_URL is missing, and modules such as
// src/lib/workday-balance.ts import it at load time. Unit tests never connect,
// so a dummy value is enough to satisfy the import guard.
process.env.DATABASE_URL ??= "postgresql://unittest:unittest@localhost:5432/unittest";
