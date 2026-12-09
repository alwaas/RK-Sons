import { beforeEach, describe, expect, it, vi } from "vitest";
import { SEED_REVIEWS } from "@/data/seed";
import { DEFAULT_STORE_SETTINGS } from "@/lib/constants";
import { signSessionToken } from "@/lib/security";

const { mockState, mockDb, mockSendResetOtp } = vi.hoisted(() => {
  const state: { cookies: Record<string, string> } = { cookies: {} };
  return {
    mockState: state,
    mockSendResetOtp: vi.fn(async () => ({ sent: true })),
    mockDb: {
      authenticateUser: vi.fn(),
      createUser: vi.fn(),
      userExistsByEmail: vi.fn(),
      resetUserPassword: vi.fn(),
      addQuery: vi.fn(),
      addNewsletterSubscriber: vi.fn(),
      upsertCoupon: vi.fn(),
      deleteCoupon: vi.fn(),
      upsertBanner: vi.fn(),
      deleteBanner: vi.fn(),
      updateSettings: vi.fn(),
      getSettings: vi.fn(),
      updateQueryStatus: vi.fn(),
      moderateReview: vi.fn(),
      deleteReview: vi.fn(),
    },
  };
});

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      mockState.cookies[name] ? { name, value: mockState.cookies[name] } : undefined,
    set: vi.fn(),
    delete: vi.fn(),
  }),
  headers: async () => new Headers(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  db: mockDb,
}));

vi.mock("@/lib/email", () => ({
  sendPasswordResetOtpEmail: mockSendResetOtp,
}));

import { POST as loginPost } from "@/app/api/auth/login/route";
import { POST as signupPost } from "@/app/api/auth/signup/route";
import { POST as logoutPost } from "@/app/api/auth/logout/route";
import { POST as resetPost } from "@/app/api/auth/reset/route";
import { POST as contactPost } from "@/app/api/contact/route";
import { POST as newsletterPost } from "@/app/api/newsletter/route";
import { POST as adminCouponsPost, DELETE as adminCouponsDelete } from "@/app/api/admin/coupons/route";
import { POST as adminBannersPost, DELETE as adminBannersDelete } from "@/app/api/admin/banners/route";
import { PATCH as adminSettingsPatch } from "@/app/api/admin/settings/route";
import { PATCH as adminQueriesPatch } from "@/app/api/admin/queries/route";
import { PATCH as adminReviewsPatch, DELETE as adminReviewsDelete } from "@/app/api/admin/reviews/route";

let ipCounter = 10;

function jsonRequest(url: string, method: string, body?: unknown, ipOverride?: string) {
  const ip = ipOverride || `203.0.113.${++ipCounter}`;
  return new Request(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": ip,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

function setAdminSession() {
  mockState.cookies.rk_session = signSessionToken({
    userId: "admin-1",
    email: "admin@rkandsons.in",
    fullName: "Showroom Admin",
    role: "admin",
  });
}

function setCustomerSession() {
  mockState.cookies.rk_session = signSessionToken({
    userId: "cust-1",
    email: "customer@example.com",
    fullName: "Aarav Verma",
    role: "customer",
  });
}

describe("Auth, Contact, Newsletter & Admin CRUD API Handlers", () => {
  beforeEach(() => {
    mockState.cookies = {};
    vi.clearAllMocks();
    mockDb.getSettings.mockResolvedValue({ ...DEFAULT_STORE_SETTINGS });
  });

  it("handles login, signup, logout, and OTP password reset flows cleanly", async () => {
    const customer = {
      id: "cust-1",
      email: "customer@rkandsons.in",
      fullName: "Aarav Verma",
      phone: "9876543210",
      role: "customer" as const,
    };

    const badLogin = await loginPost(
      jsonRequest("http://localhost/api/auth/login", "POST", { email: "bad", password: "123" })
    );
    expect(badLogin.status).toBe(400);

    mockDb.authenticateUser.mockResolvedValueOnce(null);
    const wrongLogin = await loginPost(
      jsonRequest("http://localhost/api/auth/login", "POST", {
        email: customer.email,
        password: "wrong-password",
      })
    );
    expect(wrongLogin.status).toBe(401);

    mockDb.authenticateUser.mockResolvedValueOnce(customer);
    const okLogin = await loginPost(
      jsonRequest("http://localhost/api/auth/login", "POST", {
        email: customer.email,
        password: "valid-password",
      })
    );
    expect(okLogin.status).toBe(200);
    const loginData = await okLogin.json();
    expect(loginData.user.email).toBe(customer.email);
    expect(okLogin.cookies.get("rk_auth")?.value).toBe("1");
    expect(okLogin.cookies.get("rk_session")?.value).toBeTruthy();

    const badSignup = await signupPost(
      jsonRequest("http://localhost/api/auth/signup", "POST", {
        email: "buyer@example.com",
        fullName: "Priya",
        phone: "12345",
        password: "password123",
      })
    );
    expect(badSignup.status).toBe(400);

    mockDb.createUser.mockResolvedValueOnce({
      user: { ...customer, id: "cust-new", email: "newbuyer@example.com", fullName: "Priya Sharma" },
    });
    const okSignup = await signupPost(
      jsonRequest("http://localhost/api/auth/signup", "POST", {
        email: "newbuyer@example.com",
        fullName: "  Priya <b>Sharma</b> ",
        phone: "9876543210",
        password: "password123",
      })
    );
    expect(okSignup.status).toBe(200);
    expect(mockDb.createUser).toHaveBeenCalledWith(
      expect.objectContaining({ fullName: "Priya Sharma", phone: "9876543210" })
    );

    const logoutRes = await logoutPost();
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.cookies.get("rk_auth")?.value).toBe("");
    expect(logoutRes.cookies.get("rk_session")?.value).toBe("");

    const badReset = await resetPost(
      jsonRequest("http://localhost/api/auth/reset", "POST", { action: "request", email: "invalid" })
    );
    expect(badReset.status).toBe(400);

    mockDb.userExistsByEmail.mockResolvedValueOnce(true);
    const reqReset = await resetPost(
      jsonRequest("http://localhost/api/auth/reset", "POST", {
        action: "request",
        email: customer.email,
      })
    );
    expect(reqReset.status).toBe(200);
    const reqJson = await reqReset.json();
    expect(mockSendResetOtp).toHaveBeenCalledWith(customer.email, reqJson.devPreviewOtp);
    expect(reqJson.resetToken).toBeTruthy();

    const badConfirm = await resetPost(
      jsonRequest("http://localhost/api/auth/reset", "POST", {
        action: "confirm",
        email: customer.email,
        otp: "000000",
        resetToken: reqJson.resetToken,
        newPassword: "new-password-123",
      })
    );
    expect(badConfirm.status).toBe(400);

    mockDb.resetUserPassword.mockResolvedValueOnce(true);
    const okConfirm = await resetPost(
      jsonRequest("http://localhost/api/auth/reset", "POST", {
        action: "confirm",
        email: customer.email,
        otp: reqJson.devPreviewOtp,
        resetToken: reqJson.resetToken,
        newPassword: "new-password-123",
      })
    );
    expect(okConfirm.status).toBe(200);
    expect(mockDb.resetUserPassword).toHaveBeenCalledWith(customer.email, "new-password-123");
  });

  it("validates and sanitizes Contact queries and Newsletter subscriptions", async () => {
    const badContact = await contactPost(
      jsonRequest("http://localhost/api/contact", "POST", {
        name: "A",
        phone: "123",
        department: "home",
        subject: "Hi",
        message: "Short",
      })
    );
    expect(badContact.status).toBe(400);

    mockDb.addQuery.mockImplementationOnce(async (payload) => ({
      id: "qry-test",
      status: "new",
      createdAt: new Date().toISOString(),
      ...payload,
    }));
    const okContact = await contactPost(
      jsonRequest("http://localhost/api/contact", "POST", {
        name: "Rohan <b>Gupta</b>",
        phone: "9876543210",
        department: "home",
        subject: "Chikankari bale quote",
        message: "Please share bale pricing for 40 metres malmal cotton suits.",
      })
    );
    expect(okContact.status).toBe(201);
    const contactJson = await okContact.json();
    expect(contactJson.query.name).toBe("Rohan Gupta");

    const badNewsletter = await newsletterPost(
      jsonRequest("http://localhost/api/newsletter", "POST", { contact: "12345" })
    );
    expect(badNewsletter.status).toBe(400);

    const okEmailNews = await newsletterPost(
      jsonRequest("http://localhost/api/newsletter", "POST", { contact: "buyer@rkandsons.in" })
    );
    expect(okEmailNews.status).toBe(200);

    const okPhoneNews = await newsletterPost(
      jsonRequest("http://localhost/api/newsletter", "POST", { contact: "+91 9876543210" })
    );
    expect(okPhoneNews.status).toBe(200);
    expect(mockDb.addNewsletterSubscriber).toHaveBeenCalledTimes(2);
  });

  it("enforces admin role and sanitizes Admin Coupons, Banners, and Settings CRUD", async () => {
    setCustomerSession();
    expect(
      (
        await adminCouponsPost(
          jsonRequest("http://localhost/api/admin/coupons", "POST", { code: "TEST10" })
        )
      ).status
    ).toBe(403);
    expect(
      (
        await adminBannersPost(
          jsonRequest("http://localhost/api/admin/banners", "POST", { title: "Eid Sale" })
        )
      ).status
    ).toBe(403);
    expect(
      (
        await adminSettingsPatch(
          jsonRequest("http://localhost/api/admin/settings", "PATCH", { codEnabled: true })
        )
      ).status
    ).toBe(403);

    setAdminSession();

    const missingCode = await adminCouponsPost(
      jsonRequest("http://localhost/api/admin/coupons", "POST", { code: "" })
    );
    expect(missingCode.status).toBe(400);

    mockDb.upsertCoupon.mockImplementationOnce(async (c) => c);
    const savedCoupon = await adminCouponsPost(
      jsonRequest("http://localhost/api/admin/coupons", "POST", {
        code: " festive15 ",
        discountType: "percentage",
        discountValue: 150,
        minOrderAmount: 1999,
        maxDiscount: 500,
      })
    );
    expect(savedCoupon.status).toBe(200);
    const couponJson = await savedCoupon.json();
    expect(couponJson.coupon.code).toBe("FESTIVE15");
    expect(couponJson.coupon.discountValue).toBe(90);

    const delCoupon = await adminCouponsDelete(
      new Request("http://localhost/api/admin/coupons?id=cpn-1", { method: "DELETE" })
    );
    expect(delCoupon.status).toBe(200);
    expect(mockDb.deleteCoupon).toHaveBeenCalledWith("cpn-1");

    mockDb.upsertBanner.mockImplementationOnce(async (b) => b);
    const savedBanner = await adminBannersPost(
      jsonRequest("http://localhost/api/admin/banners", "POST", {
        title: "Eid Special Handloom Edit",
        ctaLink: "javascript:alert(1)",
        imageUrl: "/images/hero-banner.jpg",
        placement: "festival",
        sortOrder: 2,
      })
    );
    expect(savedBanner.status).toBe(200);
    const bannerJson = await savedBanner.json();
    expect(bannerJson.banner.ctaLink).toBe("/shop");
    expect(bannerJson.banner.placement).toBe("festival");

    const delBanner = await adminBannersDelete(
      new Request("http://localhost/api/admin/banners?id=ban-1", { method: "DELETE" })
    );
    expect(delBanner.status).toBe(200);

    mockDb.updateSettings.mockImplementationOnce(async (patch) => ({
      ...DEFAULT_STORE_SETTINGS,
      ...patch,
    }));
    const updatedSettings = await adminSettingsPatch(
      jsonRequest("http://localhost/api/admin/settings", "PATCH", {
        freeShippingThreshold: 1299,
        codAllowedPincodes: ["224190", "invalid", "224122"],
        promoBannerCode: "rks10",
      })
    );
    expect(updatedSettings.status).toBe(200);
    const settingsJson = await updatedSettings.json();
    expect(settingsJson.settings.freeShippingThreshold).toBe(1299);
    expect(settingsJson.settings.codAllowedPincodes).toEqual(["224190", "224122"]);
    expect(settingsJson.settings.promoBannerCode).toBe("RKS10");
  });

  it("enforces admin role and status rules on Admin Queries & Reviews moderation", async () => {
    setCustomerSession();
    expect(
      (
        await adminQueriesPatch(
          jsonRequest("http://localhost/api/admin/queries", "PATCH", {
            id: "qry-1",
            status: "resolved",
          })
        )
      ).status
    ).toBe(403);
    expect(
      (
        await adminReviewsPatch(
          jsonRequest("http://localhost/api/admin/reviews", "PATCH", {
            id: SEED_REVIEWS[0].id,
            isApproved: true,
          })
        )
      ).status
    ).toBe(403);

    setAdminSession();

    const badStatus = await adminQueriesPatch(
      jsonRequest("http://localhost/api/admin/queries", "PATCH", {
        id: "qry-1",
        status: "unknown",
      })
    );
    expect(badStatus.status).toBe(400);

    mockDb.updateQueryStatus.mockResolvedValueOnce(null);
    const missingQuery = await adminQueriesPatch(
      jsonRequest("http://localhost/api/admin/queries", "PATCH", {
        id: "qry-missing",
        status: "resolved",
      })
    );
    expect(missingQuery.status).toBe(404);

    mockDb.updateQueryStatus.mockResolvedValueOnce({ id: "qry-1", status: "resolved" });
    const okQuery = await adminQueriesPatch(
      jsonRequest("http://localhost/api/admin/queries", "PATCH", {
        id: "qry-1",
        status: "resolved",
      })
    );
    expect(okQuery.status).toBe(200);

    mockDb.moderateReview.mockResolvedValueOnce({ ...SEED_REVIEWS[0], isApproved: true });
    const okReview = await adminReviewsPatch(
      jsonRequest("http://localhost/api/admin/reviews", "PATCH", {
        id: SEED_REVIEWS[0].id,
        isApproved: true,
      })
    );
    expect(okReview.status).toBe(200);

    const delReview = await adminReviewsDelete(
      new Request(`http://localhost/api/admin/reviews?id=${SEED_REVIEWS[0].id}`, {
        method: "DELETE",
      })
    );
    expect(delReview.status).toBe(200);
    expect(mockDb.deleteReview).toHaveBeenCalledWith(SEED_REVIEWS[0].id);
  });
});
