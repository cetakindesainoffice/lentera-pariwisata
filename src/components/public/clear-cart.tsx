"use client";

import { useEffect } from "react";
import { writeCart } from "@/lib/cart";

export function ClearCartOnMount() {
  useEffect(() => {
    writeCart(null);
  }, []);
  return null;
}
