import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Profile } from "@/types";

export type SessionProfile = Pick<Profile, "id" | "full_name" | "role" | "is_active">;

export async function getCurrentProfile(): Promise<SessionProfile | null> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return null;

    const { data: profile } = await supabase
      .from("profiles")
      .select("id, full_name, role, is_active")
      .eq("id", userData.user.id)
      .maybeSingle();

    if (!profile) return null;
    if (!profile.is_active) return null;
    return profile as SessionProfile;
  } catch {
    return null;
  }
}

export async function requireAdmin(): Promise<SessionProfile> {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/admin/login");
  return profile;
}

export async function requireSuperAdmin(): Promise<SessionProfile> {
  const profile = await requireAdmin();
  if (profile.role !== "super_admin") redirect("/admin/dashboard?error=forbidden");
  return profile;
}

/** Guard untuk server action admin — melempar error bila tidak berhak. */
export async function assertAdmin(): Promise<SessionProfile> {
  const profile = await getCurrentProfile();
  if (!profile) throw new Error("UNAUTHORIZED");
  return profile;
}

export async function assertSuperAdmin(): Promise<SessionProfile> {
  const profile = await assertAdmin();
  if (profile.role !== "super_admin") throw new Error("FORBIDDEN");
  return profile;
}
