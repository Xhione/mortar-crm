"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { AuthError } from "next-auth";
import { signIn, signOut, demoEnabled } from "@/auth";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export type LoginState = { error?: string };

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const ip = clientIp(await headers());
  if (!rateLimit(`login:${ip}`, 8, 15 * 60_000).ok) return { error: "Too many attempts. Try again in 15 minutes." };
  try {
    await signIn("credentials", { email: String(formData.get("email") ?? ""), password: String(formData.get("password") ?? ""), redirectTo: "/app" });
    return {};
  } catch (e) {
    if (e instanceof AuthError) return { error: "Wrong email or password." };
    throw e; // a successful sign-in "throws" a redirect
  }
}

export async function demoLogin(formData: FormData) {
  const role = String(formData.get("role") ?? "");
  if (!demoEnabled() || !["OWNER", "OFFICE", "CREW"].includes(role)) redirect("/login");
  await signIn("demo", { role, redirectTo: role === "CREW" ? "/app/schedule" : "/app" });
}

export async function logout() {
  await signOut({ redirectTo: "/login" });
}
