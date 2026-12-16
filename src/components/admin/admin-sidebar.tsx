"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bus,
  FileText,
  LayoutDashboard,
  Package,
  ScrollText,
  Settings,
  Tag,
  Undo2,
  Wallet,
  MapPin,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/pesanan", label: "Pesanan", icon: Package },
  { href: "/admin/armada", label: "Armada", icon: Bus },
  { href: "/admin/tujuan", label: "Tujuan", icon: MapPin },
  { href: "/admin/harga", label: "Harga", icon: Tag },
  { href: "/admin/permintaan", label: "Permintaan", icon: Undo2 },
  { href: "/admin/refund", label: "Refund", icon: Wallet },
  { href: "/admin/laporan", label: "Laporan", icon: FileText },
  { href: "/admin/pengaturan", label: "Pengaturan", icon: Settings, superOnly: false },
  { href: "/admin/audit", label: "Audit Log", icon: ScrollText },
];

export function AdminSidebar({ role }: { role: string }) {
  const pathname = usePathname();

  return (
    <aside className="hidden w-60 shrink-0 border-r border-ink-200 bg-white lg:block">
      <div className="sticky top-0 flex h-screen flex-col">
        <div className="flex h-16 items-center gap-2 border-b border-ink-200 px-5">
          <span className="grid size-8 place-items-center rounded-lg bg-brand-700 text-white">
            <Bus className="size-4" aria-hidden />
          </span>
          <div className="leading-tight">
            <p className="text-sm font-bold text-ink-900">Lentera</p>
            <p className="text-[10px] uppercase tracking-wide text-ink-400">Panel Admin</p>
          </div>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
          {ITEMS.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active ? "bg-brand-50 text-brand-800" : "text-ink-600 hover:bg-ink-100 hover:text-ink-900",
                )}
              >
                <item.icon className="size-4" aria-hidden />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-ink-200 p-3">
          <p className="rounded-md bg-ink-50 px-2.5 py-1.5 text-[11px] text-ink-500">
            Peran: <span className="font-medium text-ink-700">{role === "super_admin" ? "Super Admin" : "Admin"}</span>
          </p>
        </div>
      </div>
    </aside>
  );
}

export function AdminMobileNav() {
  const pathname = usePathname();

  return (
    <details className="relative lg:hidden">
      <summary className="grid size-9 cursor-pointer list-none place-items-center rounded-md border border-ink-300 text-ink-600">
        <LayoutDashboard className="size-4" aria-hidden />
        <span className="sr-only">Menu admin</span>
      </summary>
      <div className="absolute right-0 z-50 mt-2 w-56 rounded-lg border border-ink-200 bg-white p-1.5 shadow-lg">
        {ITEMS.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2 rounded-md px-3 py-2 text-sm",
                active ? "bg-brand-50 text-brand-800" : "text-ink-700 hover:bg-ink-100",
              )}
            >
              <item.icon className="size-4" aria-hidden />
              {item.label}
            </Link>
          );
        })}
      </div>
    </details>
  );
}
