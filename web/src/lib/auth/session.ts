import { getIronSession } from "iron-session";
import { cookies } from "next/headers";
import type { UserSession } from "@/types/auth";

export interface SessionData {
  user?: UserSession;
}

export const sessionOptions = {
  password: process.env.SESSION_SECRET ?? "gearnear-session-secret-min-32-chars-long",
  cookieName: "gearnear_session",
  cookieOptions: {
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    sameSite: "lax" as const,
    maxAge: 60 * 60 * 24 * 30, // 30 days
  },
};

export async function getSession() {
  const session = await getIronSession<SessionData>(
    await cookies(),
    sessionOptions
  );
  return session;
}

export async function getUser(): Promise<UserSession | null> {
  const session = await getSession();
  return session.user ?? null;
}
