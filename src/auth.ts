import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { DEMO_LOGINS } from "@/lib/sample-data";
import type { Role } from "@/lib/stages";

export const demoEnabled = () => process.env.DEMO_MODE === "true";

const credentialsSchema = z.object({ email: z.email(), password: z.string().min(1).max(200) });
const demoSchema = z.object({ role: z.enum(["OWNER", "OFFICE", "CREW"]) });

class InvalidLogin extends CredentialsSignin {
  code = "invalid_login";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt", maxAge: 60 * 60 * 10 },
  pages: { signIn: "/login" },
  trustHost: true,
  providers: [
    Credentials({
      id: "credentials",
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) throw new InvalidLogin();
        const user = await db.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
        if (!user || user.demo || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) throw new InvalidLogin();
        return { id: user.id, email: user.email, name: user.name };
      },
    }),
    // One-click demo logins (owner, office, crew) for portfolio visitors. Only when DEMO_MODE=true.
    Credentials({
      id: "demo",
      credentials: { role: {} },
      async authorize(raw) {
        if (!demoEnabled()) return null;
        const parsed = demoSchema.safeParse(raw);
        if (!parsed.success) return null;
        const user = await db.user.findUnique({ where: { email: DEMO_LOGINS[parsed.data.role] } });
        return user ? { id: user.id, email: user.email, name: user.name } : null;
      },
    }),
  ],
});

export type Viewer = { id: string; name: string; email: string; role: Role; color: string; demo: boolean };

/** Signed-in user, read fresh from the database (a changed role applies at once). Null when signed out. */
export async function getViewer(): Promise<Viewer | null> {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) return null;
  const user = await db.user.findUnique({ where: { email }, select: { id: true, name: true, email: true, role: true, color: true, demo: true } });
  return user;
}

/** For pages: sends visitors to the login page, and people without the right role to their home page. */
export async function requireViewer(roles?: Role[]): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");
  if (roles && !roles.includes(viewer.role)) redirect(viewer.role === "CREW" ? "/app/schedule" : "/app");
  return viewer;
}

/** For server actions: throws instead of redirecting. */
export async function assertViewer(roles?: Role[]): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) throw new Error("Please sign in again.");
  if (roles && !roles.includes(viewer.role)) throw new Error("Your role cannot do this.");
  return viewer;
}

export const STAFF: Role[] = ["OWNER", "OFFICE"];
