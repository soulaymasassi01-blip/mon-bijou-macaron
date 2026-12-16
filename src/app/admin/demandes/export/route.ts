import { NextResponse, type NextRequest } from "next/server";
import { getCurrentProfile } from "@/lib/auth";
import { serverClient } from "@/lib/supabase/server";
import { toCsv } from "@/lib/csv";
import { INQUIRY_STATUS_LABEL } from "@/lib/format";

export async function GET(req: NextRequest) {
  const profile = await getCurrentProfile();
  if (!profile?.is_active) return new NextResponse("Accès refusé", { status: 401 });
  const type = req.nextUrl.searchParams.get("type") === "messages" ? "messages" : "devis";
  const status = req.nextUrl.searchParams.get("statut");
  const db = await serverClient();
  const cols = type === "devis"
    ? ["created_at", "status", "request_type", "full_name", "company", "phone", "email", "event_type", "event_date", "guest_count", "quantity", "products_wanted", "budget", "colors", "customization", "message", "internal_notes"]
    : ["created_at", "status", "full_name", "phone", "email", "subject", "message", "internal_notes"];
  let q = db.from(type === "devis" ? "quote_requests" : "contact_messages").select(cols.join(",")).order("created_at", { ascending: false }).limit(5000);
  if (status && status in INQUIRY_STATUS_LABEL) q = q.eq("status", status);
  const { data, error } = await q;
  if (error) return new NextResponse(error.message, { status: 500 });
  const rows = (data ?? []) as unknown as Record<string, unknown>[];
  const csv = toCsv(cols, rows.map((r) => ({ ...r, status: INQUIRY_STATUS_LABEL[String(r.status)] ?? r.status })));
  const date = new Date().toISOString().slice(0, 10);
  return new NextResponse("﻿" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="demandes-${type}-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
