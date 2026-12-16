import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: false, supabase: "not_configured" }, { status: 503 });
  }

  try {
    const supabase = createAdminClient();
    const { error } = await supabase.from("app_settings").select("id").eq("id", 1).maybeSingle();
    if (error) throw new Error(error.message);
    return NextResponse.json({
      ok: true,
      supabase: "reachable",
      time: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, supabase: "unreachable", error: error instanceof Error ? error.message : "unknown" },
      { status: 503 },
    );
  }
}
