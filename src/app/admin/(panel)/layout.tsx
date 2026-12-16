import Link from "next/link";
import { ExternalLink, LogOut } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { AdminMobileNav, AdminSidebar } from "@/components/admin/admin-sidebar";
import { logoutAdminAction } from "@/server/actions/auth";

export const dynamic = "force-dynamic";

export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireAdmin();

  return (
    <div className="min-h-screen bg-ink-100 lg:flex">
      <AdminSidebar role={profile.role} />

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-ink-200 bg-white/95 px-4 backdrop-blur lg:px-8">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-ink-900">
              {profile.full_name ?? "Admin"}
            </p>
            <p className="text-[11px] text-ink-500">
              {profile.role === "super_admin" ? "Super Admin" : "Admin Operasional"}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              target="_blank"
              className="hidden items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-ink-600 hover:bg-ink-100 sm:inline-flex"
            >
              <ExternalLink className="size-3.5" aria-hidden />
              Lihat Situs
            </Link>
            <form action={logoutAdminAction}>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-ink-600 hover:bg-ink-100"
              >
                <LogOut className="size-3.5" aria-hidden />
                Keluar
              </button>
            </form>
            <AdminMobileNav />
          </div>
        </header>

        <main className="px-4 py-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
