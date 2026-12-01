"use client";

import { useEffect } from "react";
import { trackStoreEvent } from "@/lib/analytics";

export function PurchaseTracker({
  orderNumber,
  total,
  items,
}: {
  orderNumber: string;
  total: number;
  items: { sku: string; title: string; price: number; quantity: number }[];
}) {
  useEffect(() => {
    const key = `rks_tracked_${orderNumber}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // Ignore storage errors
    }

    trackStoreEvent("purchase", {
      transactionId: orderNumber,
      value: total,
      items: items.map((i) => ({
        item_id: i.sku,
        item_name: i.title,
        price: i.price,
        quantity: i.quantity,
      })),
    });
  }, [orderNumber, total, items]);

  return null;
}

