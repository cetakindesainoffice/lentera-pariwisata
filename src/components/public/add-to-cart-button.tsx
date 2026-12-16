"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { addToCart, type CartItem } from "@/lib/cart";

export function AddToCartButton({
  context,
  item,
  label = "Tambah",
}: {
  context: {
    destinationId: string;
    destinationName: string;
    startDate: string;
    endDate: string;
    totalDays: number;
  };
  item: CartItem;
  label?: string;
}) {
  const router = useRouter();
  const [added, setAdded] = useState(false);

  function handleAdd() {
    const result = addToCart(context, item);
    setAdded(true);
    if (result.replaced) {
      toast.info("Keranjang diganti", {
        description: "Tujuan atau tanggal berbeda, keranjang sebelumnya dikosongkan.",
      });
    } else {
      toast.success(`${item.name} ditambahkan ke pesanan.`, {
        action: { label: "Lihat", onClick: () => router.push("/checkout") },
      });
    }
  }

  return (
    <Button size="sm" variant={added ? "success" : "primary"} onClick={handleAdd} type="button">
      {added ? <Check className="size-4" aria-hidden /> : <Plus className="size-4" aria-hidden />}
      {added ? "Ditambahkan" : label}
    </Button>
  );
}
