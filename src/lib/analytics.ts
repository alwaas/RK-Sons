declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  }
}

export type StoreAnalyticsEvent =
  | "view_item"
  | "add_to_cart"
  | "begin_checkout"
  | "purchase"
  | "wholesale_quote";

export function trackStoreEvent(
  event: StoreAnalyticsEvent,
  params: {
    currency?: string;
    value?: number;
    transactionId?: string;
    items?: { item_id: string; item_name: string; price?: number; quantity?: number }[];
    label?: string;
  }
): void {
  if (typeof window === "undefined") return;
  try {
    if (typeof window.gtag === "function") {
      window.gtag("event", event, {
        currency: params.currency || "INR",
        value: params.value,
        transaction_id: params.transactionId,
        items: params.items,
        event_label: params.label,
      });
    }

    if (typeof window.fbq === "function") {
      const fbMap: Record<StoreAnalyticsEvent, string> = {
        view_item: "ViewContent",
        add_to_cart: "AddToCart",
        begin_checkout: "InitiateCheckout",
        purchase: "Purchase",
        wholesale_quote: "Lead",
      };
      window.fbq("track", fbMap[event], {
        currency: params.currency || "INR",
        value: params.value || 0,
        content_ids: params.items?.map((i) => i.item_id),
      });
    }
  } catch {
    // Analytics must never break storefront interactions
  }
}

