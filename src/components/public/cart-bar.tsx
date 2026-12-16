"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { cartSubtotal, readCart, type Cart } from "@/lib/cart";
import { formatCurrency } from "@/lib/format";
import { buttonClass } from "@/components/ui/button";

export function CartBar() {
  const [cart, setCart] = useState<Cart | null>(null);

  useEffect(() => {
    const sync = () => setCart(readCart());
    sync();
    window.addEventListener("lentera:cart", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("lentera:cart", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  if (!cart) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-ink-200 bg-white/95 shadow-[0_-4px_20px_rgba(15,23,42,0.08)] backdrop-blur">
      <div className="container-page flex items-center justify-between gap-3 py-3">
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-lg bg-brand-50 text-brand-700">
            <ShoppingBag className="size-4" aria-hidden />
          </span>
          <div className="leading-tight">
            <p className="text-sm font-semibold text-ink-900">
              {cart.items.length} unit · {cart.destinationName}
            </p>
            <p className="text-xs text-ink-500">
              {cart.totalDays} hari · Estimasi {formatCurrency(cartSubtotal(cart))}
            </p>
          </div>
        </div>
        <Link href="/checkout" className={buttonClass({ size: "sm" })}>
          Lanjut <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </div>
  );
}
