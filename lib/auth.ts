// lib/auth.ts
import NextAuth from "next-auth";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { extractClientIpFromHeaders, LIMITS, rateLimit } from "@/lib/rate-limit";
import { accounts, sessions, users, verificationTokens } from "@/lib/db/schema";
import { sql } from "drizzle-orm";

export const { handlers, signIn, signOut, auth } = NextAuth({
  // Tanpa daftar ini adapter mencari tabel bawaannya ("user", "account"), yang tidak ada di database EduHub.
  adapter: DrizzleAdapter(db, {
    usersTable: users,
    accountsTable: accounts,
    sessionsTable: sessions,
    verificationTokensTable: verificationTokens,
  }),
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID!,
      clientSecret: process.env.AUTH_GOOGLE_SECRET!,
    }),
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, request) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const ip = request?.headers
          ? extractClientIpFromHeaders(request.headers)
          : "unknown";
        // Slows down password spraying from a single IP before querying the database.
        if (await rateLimit(`login-ip:${ip}`, LIMITS.loginPerIp)) return null;

        const email = String(credentials.email).trim().toLowerCase();

        // Slows down password guessing against one account.
        if (await rateLimit(`login:${email}`, LIMITS.loginPerEmail)) return null;
        const password = credentials.password as string;

        const user = await db.query.users.findFirst({
          where: sql`lower(${users.email}) = ${email}`,
        });

        if (!user || !user.password) {
          return null;
        }

        const isValid = await bcrypt.compare(password, user.password);

        if (!isValid) {
          return null;
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.id) {
        session.user.id = token.id as string;
      }
      return session;
    },
  },
});
