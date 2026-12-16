import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ImageIcon } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { deleteBusAction, deleteBusImageAction } from "@/server/actions/admin";
import { Card, CardBody, CardHeader, Badge } from "@/components/ui/card";
import { BusForm } from "@/components/admin/bus-form";
import { BusImageForm } from "@/components/admin/bus-image-form";
import { ActionButton } from "@/components/admin/action-button";
import type { Bus } from "@/types";

export const dynamic = "force-dynamic";

export default async function AdminBusDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;

  const supabase = createAdminClient();
  const { data } = await supabase.from("buses").select("*, bus_images(*)").eq("id", id).maybeSingle();
  const bus = data as Bus | null;
  if (!bus) notFound();

  const images = (bus.bus_images ?? []).sort((a, b) => a.sort_order - b.sort_order);

  return (
    <div className="space-y-5">
      <div>
        <Link href="/admin/armada" className="inline-flex items-center gap-1 text-xs text-ink-500 hover:text-brand-700">
          <ArrowLeft className="size-3.5" aria-hidden /> Kembali ke armada
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-ink-900">{bus.name}</h1>
              <Badge className={bus.is_active ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-red-50 text-red-700 ring-red-200"}>
                {bus.is_active ? "Aktif" : "Nonaktif"}
              </Badge>
            </div>
            <p className="mt-0.5 text-sm text-ink-500">{bus.plate_number} · {bus.capacity} penumpang</p>
          </div>
          <ActionButton
            action={deleteBusAction.bind(null, bus.id)}
            label="Hapus unit"
            variant="danger"
            confirmText="Hapus unit ini? Tindakan tidak dapat dibatalkan."
            successMessage="Unit dihapus."
          />
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
        <Card>
          <CardHeader title="Data unit" />
          <CardBody>
            <BusForm bus={bus} />
          </CardBody>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader title="Galeri foto" description={`${images.length} foto`} />
            <CardBody className="space-y-4">
              {images.length ? (
                <div className="grid grid-cols-2 gap-3">
                  {images.map((image) => (
                    <div key={image.id} className="space-y-1.5">
                      <div className="aspect-[4/3] overflow-hidden rounded-lg bg-ink-100">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={image.image_url} alt={image.alt_text ?? bus.name} className="h-full w-full object-cover" />
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        {image.is_primary ? (
                          <span className="text-[10px] font-medium text-brand-700">Utama</span>
                        ) : (
                          <span className="text-[10px] text-ink-400">Foto</span>
                        )}
                        <ActionButton
                          action={deleteBusImageAction.bind(null, image.id)}
                          label="Hapus"
                          variant="ghost"
                          size="sm"
                          confirmText="Hapus foto ini?"
                          successMessage="Foto dihapus."
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="flex items-center gap-2 text-sm text-ink-500">
                  <ImageIcon className="size-4" aria-hidden /> Belum ada foto.
                </p>
              )}

              <BusImageForm busId={bus.id} />
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
