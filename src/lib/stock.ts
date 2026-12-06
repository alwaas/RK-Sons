import type { CartItem, Product } from "@/types/store";

export class InsufficientStockError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InsufficientStockError";
  }
}

export function applyStockAdjustment(
  product: Product,
  color: string,
  delta: number
): Product {
  const nextStock = Math.max(0, product.stock + delta);
  const nextVariants = product.variants.map((v) =>
    v.colorName === color
      ? { ...v, stock: Math.max(0, v.stock + delta) }
      : v
  );
  return { ...product, stock: nextStock, variants: nextVariants };
}

export function canFulfillStockLine(
  product: Product,
  color: string,
  quantity: number
): { ok: true } | { ok: false; reason: string } {
  if (!product.isActive) {
    return { ok: false, reason: `"${product.title}" is currently unavailable.` };
  }
  if (product.stock < quantity) {
    return {
      ok: false,
      reason: `Insufficient stock for "${product.title}". Available: ${product.stock}`,
    };
  }
  const variant = product.variants.find((v) => v.colorName === color);
  if (variant && variant.stock < quantity) {
    return {
      ok: false,
      reason: `Insufficient stock for "${product.title}" (${variant.colorName}). Available: ${variant.stock}`,
    };
  }
  return { ok: true };
}

export function applyOrderStockReservation(
  products: Product[],
  items: Pick<CartItem, "productId" | "color" | "quantity">[]
): Product[] {
  const nextProducts = products.map((p) => ({
    ...p,
    variants: p.variants.map((v) => ({ ...v })),
  }));

  for (const item of items) {
    const idx = nextProducts.findIndex((p) => p.id === item.productId);
    if (idx < 0) {
      throw new InsufficientStockError(
        "One or more products in your cart are unavailable."
      );
    }
    const check = canFulfillStockLine(
      nextProducts[idx],
      item.color,
      item.quantity
    );
    if (!check.ok) {
      throw new InsufficientStockError(check.reason);
    }
    nextProducts[idx] = applyStockAdjustment(
      nextProducts[idx],
      item.color,
      -item.quantity
    );
  }
  return nextProducts;
}
