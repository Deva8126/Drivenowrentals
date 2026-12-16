import { PriceBreakdown } from "@/types";

export const INSURANCE_PER_DAY = 299;
export const GST_RATE = 0.18;

export function calculateDays(startDate: string, endDate: string): number {
  if (!startDate || !endDate) return 1;
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 1;
  const diffMs = end.getTime() - start.getTime();
  const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  return Math.max(1, days);
}

export function calculatePriceBreakdown(
  pricePerDay: number,
  startDate: string,
  endDate: string
): PriceBreakdown {
  const days = calculateDays(startDate, endDate);
  const baseAmount = Math.round(pricePerDay * days);
  const insuranceAmount = Math.round(days * INSURANCE_PER_DAY);
  const taxAmount = Math.round((baseAmount + insuranceAmount) * GST_RATE);
  const totalPrice = baseAmount + insuranceAmount + taxAmount;

  return {
    days,
    pricePerDay,
    baseAmount,
    insuranceAmount,
    taxAmount,
    totalPrice,
  };
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function generateBookingCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "DN-";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function getOffsetDateString(offsetDays = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString().split("T")[0];
}

export function generateReferenceId(prefix: string): string {
  return `${prefix}_${Date.now()}`;
}
