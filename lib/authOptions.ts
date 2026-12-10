// lib/authOptions.ts
import type { NextAuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';

const allowed = (process.env.ALLOWED_EMAIL_DOMAINS || '')
  .split(',')
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
      authorization: { params: { prompt: 'select_account', access_type: 'online' } },
    }),
  ],
  session: { strategy: 'jwt', maxAge: 60 * 60 * 8 },
  callbacks: {
    async signIn({ profile }) {
      const email = String(profile?.email || '').toLowerCase();
      if (!email) return false;
      const domain = email.split('@')[1] || '';
      if (allowed.length === 0) return true;
      return allowed.includes(domain);
    },
  },
  pages: { signIn: '/login', error: '/login' },
};