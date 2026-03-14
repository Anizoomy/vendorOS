// const { PrismaClient } = require('@prisma/client');
// const { PrismaPg } = require('@prisma/adapter-pg');

// const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });

// const prisma = new PrismaClient({
//   adapter,
//   log:
//     process.env.NODE_ENV === 'development'
//       ? ['query', 'warn', 'error']
//       : ['error'],
// });

// module.exports = prisma;

// const { PrismaClient } = require('@prisma/client');
// const { PrismaPg }     = require('@prisma/adapter-pg');
// const { Pool }         = require('pg');

// const pool    = new Pool({ connectionString: process.env.DATABASE_URL });
// const adapter = new PrismaPg(pool);

// const prisma = new PrismaClient({
//   adapter,
//   log: process.env.NODE_ENV === 'development'
//     ? ['query', 'warn', 'error']
//     : ['error'],
// });

// module.exports = prisma;

const { PrismaClient } = require('@prisma/client');
const { PrismaPg }     = require('@prisma/adapter-pg');
const { Pool }         = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false, // required for Render PostgreSQL
  },
});

const adapter = new PrismaPg(pool);

const prisma = new PrismaClient({
  adapter,
  log: process.env.NODE_ENV === 'development'
    ? ['query', 'warn', 'error']
    : ['error'],
});

module.exports = prisma;