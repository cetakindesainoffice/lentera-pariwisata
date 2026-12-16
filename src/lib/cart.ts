export type CartItem = {
  busId: string;
  name: string;
  plate: string;
  pricePerDay: number;
  capacity: number;
};

export type Cart = {
  destinationId: string;
  destinationName: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  items: CartItem[];
};

export const CART_KEY = "lentera_cart_v1";

export function readCart(): Cart | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CART_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Cart;
    if (!parsed?.items?.length) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeCart(cart: Cart | null): void {
  if (typeof window === "undefined") return;
  if (!cart) {
    window.localStorage.removeItem(CART_KEY);
  } else {
    window.localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }
  window.dispatchEvent(new Event("lentera:cart"));
}

export function addToCart(
  context: Omit<Cart, "items">,
  item: CartItem,
): { cart: Cart; replaced: boolean } {
  const existing = readCart();
  const sameContext =
    existing &&
    existing.destinationId === context.destinationId &&
    existing.startDate === context.startDate &&
    existing.endDate === context.endDate;

  const base: Cart = sameContext ? existing! : { ...context, items: [] };
  const items = base.items.some((entry) => entry.busId === item.busId)
    ? base.items
    : [...base.items, item];

  const cart = { ...base, items };
  writeCart(cart);
  return { cart, replaced: Boolean(existing && !sameContext) };
}

export function removeFromCart(busId: string): Cart | null {
  const cart = readCart();
  if (!cart) return null;
  const items = cart.items.filter((item) => item.busId !== busId);
  const next = items.length ? { ...cart, items } : null;
  writeCart(next);
  return next;
}

export function cartSubtotal(cart: Cart | null): number {
  if (!cart) return 0;
  return cart.items.reduce((sum, item) => sum + item.pricePerDay * cart.totalDays, 0);
}

export function cartCapacity(cart: Cart | null): number {
  if (!cart) return 0;
  return cart.items.reduce((sum, item) => sum + item.capacity, 0);
}
