import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { recordStat } from "@/lib/stats";

const schema = z.object({
  propertyId: z.string().min(1).max(40),
  event: z.enum(["view", "whatsapp", "phone"]),
});

// Recibe eventos de navigator.sendBeacon desde la ficha de propiedad.
export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });

  const { propertyId, event } = parsed.data;
  const exists = await db.property.count({ where: { id: propertyId, status: "PUBLICADO" } });
  if (!exists) return NextResponse.json({ ok: false }, { status: 404 });

  await recordStat(propertyId, event);
  return NextResponse.json({ ok: true });
}
