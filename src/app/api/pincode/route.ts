import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isCodAvailableForPincode } from "@/lib/pricing";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const pincode = (searchParams.get("pincode") || "").trim();

  if (!/^[1-9]\d{5}$/.test(pincode)) {
    return NextResponse.json(
      { valid: false, codAvailable: false, message: "Enter a valid 6-digit PIN code" },
      { status: 400 }
    );
  }

  const settings = await db.getSettings();
  const codAvailable = isCodAvailableForPincode(pincode, settings);

  return NextResponse.json({
    valid: true,
    pincode,
    codAvailable,
    freeShippingThreshold: settings.freeShippingThreshold,
    standardShippingFee: settings.standardShippingFee,
    message: codAvailable
      ? "Cash on Delivery (COD) & Fast Local Delivery available in Tanda area."
      : "Pan-India Prepaid Delivery available (UPI/Cards/Netbanking). COD is available in Tanda area only.",
  });
}
