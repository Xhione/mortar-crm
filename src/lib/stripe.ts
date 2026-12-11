import "server-only";
import Stripe from "stripe";

let client: Stripe | null = null;

/** Stripe client, or null when no key is set (the shop then uses its built-in demo checkout). */
export function stripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  if (!key.startsWith("sk_test_") && process.env.ALLOW_LIVE_STRIPE !== "true") throw new Error("Only Stripe test keys are allowed in this demo.");
  client ??= new Stripe(key);
  return client;
}
