"use client";

import { useActionState } from "react";
import { Save } from "lucide-react";
import { updateProfileAction } from "@/server/actions/admin";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form";
import { Alert } from "@/components/ui/alert";
import type { Profile } from "@/types";

export function ProfileForm({ profile, isSelf }: { profile: Profile; isSelf: boolean }) {
  const [state, formAction, pending] = useActionState(updateProfileAction, null);

  return (
    <form action={formAction} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="profileId" value={profile.id} />
      <Select
        name="role"
        defaultValue={profile.role}
        disabled={isSelf}
        className="h-9 w-36 text-xs"
        aria-label={`Peran ${profile.full_name ?? profile.id}`}
      >
        <option value="admin">Admin</option>
        <option value="super_admin">Super Admin</option>
      </Select>
      <label className="flex items-center gap-1.5 text-xs text-ink-600">
        <input
          type="checkbox"
          name="isActive"
          defaultChecked={profile.is_active}
          disabled={isSelf}
          className="size-3.5 rounded border-ink-300 text-brand-700"
        />
        Aktif
      </label>
      <Button type="submit" size="sm" variant="outline" loading={pending} disabled={isSelf}>
        <Save className="size-3.5" aria-hidden /> Simpan
      </Button>
      {isSelf ? <span className="text-[11px] text-ink-500">Akun Anda</span> : null}
      {state?.ok ? <span className="text-[11px] text-emerald-700">Tersimpan</span> : null}
      {state && !state.ok ? <Alert tone="danger">{state.error}</Alert> : null}
    </form>
  );
}
