import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { nextCookies } from 'better-auth/next-js';
import { db } from '@/db';
import * as schema from '@/db/schema';

export const auth = betterAuth({
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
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
  rateLimit: {
    enabled: false,
  },
  advanced: {
    useSecureCookies: process.env.NODE_ENV === 'production',
  },
  user: {
    additionalFields: {
      role: {
        type: 'string',
        defaultValue: 'diaspora_owner',
      },
    },
  },
  plugins: [nextCookies()],
});