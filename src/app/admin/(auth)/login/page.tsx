import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Bus } from "lucide-react";
import { LoginForm } from "@/components/admin/login-form";

export const metadata: Metadata = { title: "Login Admin" };

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  return (
    <div className="grid min-h-screen place-items-center bg-ink-100 px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand-700 text-white">
            <Bus className="size-6" strokeWidth={1.5} aria-hidden />
          </span>
          <h1 className="mt-5 text-2xl font-medium tracking-tight text-ink-900">Panel Admin</h1>
          <p className="mt-1 text-sm text-ink-500">PO Bus Lentera Pariwisata</p>
        </div>

        <div className="mt-7 rounded-[24px] border border-ink-200 bg-white p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] sm:p-8">
          <LoginForm next={next ?? "/admin/dashboard"} />
          <p className="mt-5 text-center text-xs leading-relaxed text-ink-500">
            Akun admin dibuat oleh Super Admin melalui Supabase Dashboard.
          </p>
        </div>

        <p className="mt-5 text-center text-xs text-ink-500">
          <Link href="/" className="inline-flex items-center gap-1.5 font-medium text-ink-700 hover:text-ink-900">
            <ArrowLeft className="size-3.5" strokeWidth={1.5} aria-hidden />
            Kembali ke situs
          </Link>
        </p>
      </div>
    </div>
  );
}
