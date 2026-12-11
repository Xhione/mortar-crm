"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertViewer, STAFF } from "@/auth";
import { db } from "@/lib/db";
import { log } from "@/lib/queries";

export type ClientFormState = { error?: string; ok?: boolean };

const schema = z.object({
  name: z.string().trim().min(2, "Enter a name").max(80),
  company: z.string().trim().max(80),
  email: z.union([z.literal(""), z.email("Check the email")]),
  phone: z.string().trim().max(40),
  address: z.string().trim().max(160),
  notes: z.string().trim().max(1000),
});

export async function updateClient(id: string, _prev: ClientFormState, form: FormData): Promise<ClientFormState> {
  const viewer = await assertViewer(STAFF);
  const parsed = schema.safeParse(Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v)])));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  await db.client.update({ where: { id }, data: parsed.data });
  await log({ kind: "edit", text: "Client details updated", clientId: id, userId: viewer.id });
  revalidatePath(`/app/clients/${id}`);
  return { ok: true };
}
