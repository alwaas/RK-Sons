export type StoreLang = "en" | "hi";

export const UI_COPY = {
  en: {
    bagTitle: "Shopping Cart",
    clearBag: "Clear All Items",
    freeShipUnlocked: "Congratulations! Your order qualifies for FREE Pan-India Shipping.",
    freeShipPromptPre: "Add",
    freeShipPromptPost: "more to unlock FREE Pan-India Shipping",
    orderSummary: "Order Summary",
    haveCoupon: "Have a Coupon Code?",
    apply: "Apply",
    subtotal: "Subtotal",
    shipping: "Pan-India Shipping",
    estimatedTotal: "Estimated Total",
    proceedCheckout: "Proceed to Checkout →",
    shareWhatsappBag: "Share Entire Bag on WhatsApp",
    secureCheckout: "Secure Checkout",
    deliveryAddress: "1. Delivery Address",
    paymentMethod: "2. Payment Method",
    orderReview: "Order Review",
    trackOrderHeading: "Track Your Order / My Orders",
    addToCart: "Add to Cart",
    buyNow: "Buy Now",
    wholesaleHeading: "Wholesale & Bulk Fabric Desk",
  },
  hi: {
    bagTitle: "शॉपिंग बैग (Cart)",
    clearBag: "बैग खाली करें",
    freeShipUnlocked: "बधाई हो! आपका ऑर्डर पूरे भारत में मुफ़्त डिलीवरी के लिए तैयार है।",
    freeShipPromptPre: "मुफ़्त डिलीवरी पाने के लिए",
    freeShipPromptPost: "का सामान और जोड़ें",
    orderSummary: "ऑर्डर का विवरण (Summary)",
    haveCoupon: "कूपन कोड लगाएं?",
    apply: "लागू करें",
    subtotal: "कुल कीमत (Subtotal)",
    shipping: "डिलीवरी शुल्क",
    estimatedTotal: "कुल देय राशि",
    proceedCheckout: "ऑर्डर पूरा करें (Checkout) →",
    shareWhatsappBag: "पूरा बैग WhatsApp पर भेजें",
    secureCheckout: "सुरक्षित चेकआउट (Checkout)",
    deliveryAddress: "1. डिलीवरी का पूरा पता",
    paymentMethod: "2. पेमेंट का तरीका चुनें",
    orderReview: "ऑर्डर समीक्षा",
    trackOrderHeading: "अपना ऑर्डर ट्रैक करें / मेरे ऑर्डर",
    addToCart: "बैग में जोड़ें",
    buyNow: "अभी खरीदें (Buy Now)",
    wholesaleHeading: "होलसेल व थान ऑर्डर डेस्क (8–50 मी.)",
  },
} as const;

export function tUi(lang: StoreLang) {
  return lang === "hi" ? UI_COPY.hi : UI_COPY.en;
}
