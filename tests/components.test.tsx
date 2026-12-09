// @vitest-environment jsdom
import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SEED_CATEGORIES, SEED_PRODUCTS } from "@/data/seed";
import { DEFAULT_STORE_SETTINGS } from "@/lib/constants";
import type { CartItem, StoreSettings } from "@/types/store";

const { mockStore } = vi.hoisted(() => ({
  mockStore: {
    cart: [] as CartItem[],
    wishlist: [] as string[],
    recentlyViewed: [] as string[],
    appliedCoupon: null,
    darkMode: false,
    lang: "en" as const,
    settings: {} as StoreSettings,
    cartCount: 0,
    cartDrawerOpen: false,
    openCartDrawer: vi.fn(),
    closeCartDrawer: vi.fn(),
    addToCart: vi.fn(),
    updateCartQty: vi.fn(),
    updateCartItemNote: vi.fn(),
    removeFromCart: vi.fn(),
    clearCart: vi.fn(),
    toggleWishlist: vi.fn(),
    isWishlisted: vi.fn(() => false),
    recordViewed: vi.fn(),
    setAppliedCoupon: vi.fn(),
    toggleDarkMode: vi.fn(),
    toggleLang: vi.fn(),
    showToast: vi.fn(() => "toast-1"),
    dismissToast: vi.fn(),
  },
}));

vi.mock("next/image", () => ({
  default: (
    props: React.ImgHTMLAttributes<HTMLImageElement> & {
      fill?: boolean;
      priority?: boolean;
    }
  ) => {
    const cleanProps = { ...props };
    delete cleanProps.fill;
    delete cleanProps.priority;
    return React.createElement("img", { ...cleanProps, alt: props.alt || "" });
  },
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
  }) => React.createElement("a", { href, ...rest }, children),
}));

vi.mock("@/components/StoreProvider", () => ({
  useStore: () => mockStore,
}));

import { CatalogBrowser } from "@/components/CatalogBrowser";
import { CartDrawer } from "@/components/CartDrawer";
import { ProductQASection } from "@/components/ProductQASection";
import { WhatsAppConcierge } from "@/components/WhatsAppConcierge";

describe("Storefront React DOM Component Interactions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockStore.settings = { ...DEFAULT_STORE_SETTINGS };
    mockStore.cart = [];
    mockStore.cartCount = 0;
    mockStore.cartDrawerOpen = false;
  });

  afterEach(() => {
    cleanup();
  });

  it("CatalogBrowser searches and filters products live in the DOM", () => {
    const sampleProducts = SEED_PRODUCTS.slice(0, 6);
    render(
      React.createElement(CatalogBrowser, {
        products: sampleProducts,
        categories: SEED_CATEGORIES,
      })
    );

    const searchInput = screen.getByPlaceholderText(/Filter by name, fabric, SKU/i);
    expect(screen.getAllByText(sampleProducts[0].title).length).toBeGreaterThan(0);

    fireEvent.change(searchInput, { target: { value: sampleProducts[1].title } });
    expect(screen.getAllByText(sampleProducts[1].title).length).toBeGreaterThan(0);
    expect(screen.queryByText(sampleProducts[0].title)).toBeNull();
  });

  it("CartDrawer renders items, updates qty, removes items, and closes on Escape", () => {
    const prod = SEED_PRODUCTS[0];
    const colorName = prod.variants[0]?.colorName || "Default";
    mockStore.cartDrawerOpen = true;
    mockStore.cartCount = 1;
    mockStore.cart = [
      {
        productId: prod.id,
        slug: prod.slug,
        title: prod.title,
        sku: prod.sku,
        image: prod.images[0],
        price: prod.price,
        mrp: prod.mrp,
        size: prod.sizes[0],
        color: colorName,
        quantity: 1,
        fabric: prod.fabric,
        department: prod.department,
      },
    ];

    render(React.createElement(CartDrawer, { upsellProducts: [] }));

    expect(screen.getByText("Your Bag (1)")).toBeTruthy();
    expect(screen.getByText(prod.title)).toBeTruthy();

    fireEvent.click(screen.getByLabelText("Increase quantity"));
    expect(mockStore.updateCartQty).toHaveBeenCalledWith(
      prod.id,
      prod.sizes[0],
      colorName,
      2,
      ""
    );

    fireEvent.click(screen.getByLabelText("Remove item"));
    expect(mockStore.removeFromCart).toHaveBeenCalledWith(
      prod.id,
      prod.sizes[0],
      colorName,
      ""
    );

    fireEvent.keyDown(window, { key: "Escape" });
    expect(mockStore.closeCartDrawer).toHaveBeenCalled();
  });

  it("ProductQASection toggles form and submits question to /api/products/questions", async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          message: "Submitted! Our Tanda textile desk will answer & publish shortly.",
        }),
        { status: 201 }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    render(
      React.createElement(ProductQASection, {
        productId: SEED_PRODUCTS[0].id,
        initialQuestions: [],
      })
    );

    fireEvent.click(screen.getByRole("button", { name: /Ask a Question/i }));

    fireEvent.change(screen.getByPlaceholderText(/Ayesha Khan/i), {
      target: { value: "Zoya Khan" },
    });
    fireEvent.change(screen.getByPlaceholderText(/direct showroom reply/i), {
      target: { value: "9876543210" },
    });
    fireEvent.change(screen.getByPlaceholderText(/dupatta pure cotton/i), {
      target: { value: "Is this 100% pure combed cotton with fast colours?" },
    });

    fireEvent.click(screen.getByRole("button", { name: /Submit Question to Showroom/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/products/questions",
        expect.objectContaining({ method: "POST" })
      );
      expect(
        screen.getByText(/Submitted! Our Tanda textile desk will answer & publish shortly\./i)
      ).toBeTruthy();
    });

    vi.unstubAllGlobals();
  });

  it("WhatsAppConcierge toggles showroom support menu open and closed", () => {
    render(React.createElement(WhatsAppConcierge));

    expect(screen.queryByText(/Direct Tanda Showroom Desk/i)).toBeNull();
    fireEvent.click(screen.getByLabelText("Open showroom WhatsApp concierge"));

    expect(screen.getByText(/Direct Tanda Showroom Desk/i)).toBeTruthy();
    expect(screen.getByText(/Wholesale 8–50 Mtr Desk/i)).toBeTruthy();

    fireEvent.click(screen.getByLabelText("Close WhatsApp concierge"));
    expect(screen.queryByText(/Direct Tanda Showroom Desk/i)).toBeNull();
  });
});
