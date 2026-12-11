import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { writeDemo, writeTeam } from "../src/lib/demo-data";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

async function main() {
  const email = (process.env.OWNER_EMAIL || "owner@harborpine.example").toLowerCase();
  const password = process.env.OWNER_PASSWORD;
  if (password) {
    const passwordHash = await bcrypt.hash(password, 10);
    await db.user.upsert({ where: { email }, update: { passwordHash, role: "OWNER" }, create: { email, name: "Company owner", passwordHash, role: "OWNER", color: "#15171c" } });
  } else {
    console.warn("OWNER_PASSWORD is empty: no owner login created (demo buttons still work in DEMO_MODE).");
  }
  // Real data is never overwritten: the demo company is written only in demo mode or into an empty database.
  if (process.env.DEMO_MODE === "true" || (await db.client.count()) === 0) await writeDemo(db);
  else await writeTeam(db);
  console.log("Seed done:", await db.client.count(), "clients,", await db.job.count(), "jobs,", await db.invoice.count(), "invoices");
}

main().finally(() => db.$disconnect());
