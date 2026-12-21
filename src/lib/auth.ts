import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { db } from '@/db';
import * as schema from '@/db/schema';

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema,
  }),
  trustedOrigins: [
    'http://localhost:3000',
    'https://*.onrender.com',
    'https://*.vercel.app',
  ],
  emailAndPassword: {
    enabled: true,
  },
  advanced: {
    ipAddress: {
      ipAddressHeaders: ['x-forwarded-for', 'x-real-ip'],
    },
  },
  rateLimit: {
    window: 60, // 60 seconds
    max: 100,   // allow up to 100 auth requests per minute per real user IP
  },
  user: {
    additionalFields: {
      role: {
        type: 'string',
        defaultValue: 'diaspora_owner',
      },
    },
  },
});