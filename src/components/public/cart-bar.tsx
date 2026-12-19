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
    <div className="fixed inset-x-3 bottom-3 z-30 sm:inset-x-auto sm:left-1/2 sm:w-[min(760px,calc(100%-2rem))] sm:-translate-x-1/2 sm:bottom-5">
      <div className="flex items-center justify-between gap-3 rounded-[22px] border border-ink-200 bg-white/95 px-4 py-3 shadow-[0_16px_50px_rgb(0,0,0,0.14)] backdrop-blur-xl sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-700 text-white">
            <ShoppingBag className="size-4" strokeWidth={1.5} aria-hidden />
          </span>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-medium text-ink-900">
              {cart.items.length} unit · {cart.destinationName}
            </p>
            <p className="mt-0.5 text-xs text-ink-500">
              {cart.totalDays} hari · Estimasi {formatCurrency(cartSubtotal(cart))}
            </p>
          </div>
        </div>
        <Link href="/checkout" className={buttonClass({ size: "sm", className: "shrink-0 rounded-xl px-4" })}>
          Checkout <ArrowRight className="size-4" strokeWidth={1.5} aria-hidden />
        </Link>
      </div>
    </div>
  );
}
