import type { Bus } from "@/types";

/** Ilustrasi lokal pengganti foto jika admin belum mengunggah foto unit. */
export function busFallbackImage(bus: Pick<Bus, "bus_type" | "capacity">): string {
  const type = bus.bus_type ?? "";
  const isMedium = /medium|minibus|hiace/i.test(type) || bus.capacity <= 39;
  return isMedium ? "/images/fleet-medium.svg" : "/images/fleet-coach.svg";
}

/** Foto utama armada: foto unggahan admin (jika ada) atau ilustrasi lokal. */
export function busCoverImage(bus: Bus): string {
  const cover = bus.bus_images?.find((image) => image.is_primary) ?? bus.bus_images?.[0];
  return cover?.image_url || busFallbackImage(bus);
}
