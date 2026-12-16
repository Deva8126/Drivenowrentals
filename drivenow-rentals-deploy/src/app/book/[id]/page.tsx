"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import Script from "next/script";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  CreditCard,
  FileUp,
  MapPin,
  ShieldCheck,
  User as UserIcon,
  Lock,
  Sparkles,
  Download,
} from "lucide-react";
import { useDriveNow } from "@/components/DriveNowProvider";
import { uploadFileToStorage } from "@/lib/supabase/storage";
import {
  calculatePriceBreakdown,
  formatINR,
  generateBookingCode,
  generateReferenceId,
  getOffsetDateString,
} from "@/lib/pricing";
import { Booking } from "@/types";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
    };
  }
}

const STEPS = [
  "Trip Dates",
  "Driver Details",
  "Driving License",
  "Payment",
  "Confirmed",
];

function BookingFlowContent() {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { cars, currentUser, createBooking, updateProfile } = useDriveNow();

  const car = useMemo(() => cars.find((c) => c.id === id), [cars, id]);

  const [today] = useState(() => getOffsetDateString(0));

  const [step, setStep] = useState(0);
  const [startDate, setStartDate] = useState(
    () => searchParams.get("start") || getOffsetDateString(0)
  );
  const [endDate, setEndDate] = useState(
    () => searchParams.get("end") || getOffsetDateString(2)
  );

  const [driverName, setDriverName] = useState(
    currentUser?.name || "Aarav Sharma"
  );
  const [driverPhone, setDriverPhone] = useState(
    currentUser?.phone || "+91 98112 45890"
  );
  const [driverEmail, setDriverEmail] = useState(
    currentUser?.email || "aarav.sharma@drivenow.in"
  );

  const [licenseNumber, setLicenseNumber] = useState(
    currentUser?.license || "HR-26-20210045123"
  );
  const [licenseFileName, setLicenseFileName] = useState("");
  const [licensePreview, setLicensePreview] = useState<string>(
    currentUser?.license_url || ""
  );
  const [licenseStorageUrl, setLicenseStorageUrl] = useState<string>(
    currentUser?.license_url || ""
  );
  const [uploadingLicense, setUploadingLicense] = useState(false);

  const [gateway, setGateway] = useState<"razorpay" | "stripe">("razorpay");
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [sandboxModalOpen, setSandboxModalOpen] = useState(false);
  const [sandboxOrderId, setSandboxOrderId] = useState("");
  const [sandboxMethod, setSandboxMethod] = useState<
    "UPI" | "Card" | "Netbanking"
  >("UPI");
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(
    null
  );

  if (!car) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-white">Car Not Found</h1>
        <Link
          href="/cars"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Browse Fleet
        </Link>
      </div>
    );
  }

  const pricing = calculatePriceBreakdown(
    car.price_per_day,
    startDate,
    endDate
  );

  const handleLicenseUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLicenseFileName(file.name);
    setUploadingLicense(true);
    try {
      const { url, previewUrl } = await uploadFileToStorage(
        "licenses",
        file,
        currentUser?.id || "guest"
      );
      setLicensePreview(previewUrl);
      setLicenseStorageUrl(url);
    } finally {
      setUploadingLicense(false);
    }
  };

  const finalizeBooking = async (
    orderId: string,
    paymentId: string,
    method: "razorpay" | "stripe"
  ) => {
    await updateProfile({
      name: driverName,
      phone: driverPhone,
      license: licenseNumber,
      license_url: licenseStorageUrl || licensePreview || undefined,
    });

    const created = await createBooking({
      booking_code: generateBookingCode(),
      car_id: car.id,
      user_id: currentUser?.id || "u-cust-1",
      car_name: car.name,
      car_image: car.image,
      car_location: car.location,
      owner_id: car.owner_id,
      start_date: startDate,
      end_date: endDate,
      days: pricing.days,
      base_amount: pricing.baseAmount,
      insurance_amount: pricing.insuranceAmount,
      tax_amount: pricing.taxAmount,
      total_price: pricing.totalPrice,
      driver_name: driverName,
      driver_phone: driverPhone,
      driver_email: driverEmail,
      license_number: licenseNumber,
      license_url: licenseStorageUrl || licensePreview || undefined,
      status: "confirmed",
      payment_status: "paid",
      payment_method: method,
      razorpay_order_id: orderId,
      razorpay_payment_id: paymentId,
    });

    setConfirmedBooking(created);
    setStep(4);
  };

  const handleStartPayment = async () => {
    setPaymentError(null);
    setPaymentLoading(true);
    try {
      if (gateway === "stripe") {
        const bookingCode = generateBookingCode();
        const res = await fetch("/api/payments/stripe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            amount: pricing.totalPrice,
            carName: car.name,
            carId: car.id,
            bookingCode,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Could not initialize Stripe");
        }
        if (data.mode === "live" && data.checkoutUrl) {
          router.push(data.checkoutUrl);
          return;
        }
        setSandboxOrderId(data.sessionId);
        setSandboxModalOpen(true);
        setPaymentLoading(false);
        return;
      }

      const res = await fetch("/api/payments/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: pricing.totalPrice,
          receipt: generateReferenceId(`dn_${car.id}`),
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Could not initialize Razorpay");
      }

      if (data.mode === "live" && window.Razorpay) {
        const rzp = new window.Razorpay({
          key: data.keyId,
          amount: data.amount,
          currency: data.currency,
          name: "DriveNow Rentals",
          description: `${car.name} (${pricing.days} days)`,
          order_id: data.orderId,
          prefill: {
            name: driverName,
            email: driverEmail,
            contact: driverPhone,
          },
          theme: { color: "#f97316" },
          handler: async (response: Record<string, string>) => {
            const verifyRes = await fetch("/api/payments/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ ...response, mode: "live" }),
            });
            const verifyData = await verifyRes.json();
            if (verifyData.verified) {
              await finalizeBooking(
                data.orderId,
                response.razorpay_payment_id,
                "razorpay"
              );
            } else {
              setPaymentError("Payment signature verification failed.");
            }
          },
        });
        rzp.open();
        setPaymentLoading(false);
        return;
      }

      setSandboxOrderId(data.orderId);
      setSandboxModalOpen(true);
      setPaymentLoading(false);
    } catch (err) {
      setPaymentError(
        err instanceof Error ? err.message : "Payment initialization failed"
      );
      setPaymentLoading(false);
    }
  };

  const handleSandboxPaySuccess = async () => {
    setPaymentLoading(true);
    if (gateway === "stripe") {
      setSandboxModalOpen(false);
      setPaymentLoading(false);
      await finalizeBooking(
        sandboxOrderId,
        generateReferenceId("pi_STRIPE"),
        "stripe"
      );
      return;
    }

    const verifyRes = await fetch("/api/payments/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        razorpay_order_id: sandboxOrderId,
        razorpay_payment_id: generateReferenceId("pay_RZP"),
        mode: "sandbox",
      }),
    });
    const verifyData = await verifyRes.json();
    setSandboxModalOpen(false);
    setPaymentLoading(false);
    if (verifyData.verified) {
      await finalizeBooking(sandboxOrderId, verifyData.paymentId, "razorpay");
    }
  };

  const downloadReceipt = (bk: Booking) => {
    const receiptText = [
      "===========================================",
      "          DRIVENOW RENTALS RECEIPT         ",
      "          Gurugram, Haryana, India         ",
      "===========================================",
      `Booking ID      : ${bk.booking_code}`,
      `Status          : ${bk.status.toUpperCase()}`,
      `Vehicle         : ${bk.car_name}`,
      `Pickup Hub      : ${bk.car_location}`,
      `Trip Window     : ${bk.start_date} to ${bk.end_date} (${bk.days} days)`,
      "-------------------------------------------",
      `Driver Name     : ${bk.driver_name}`,
      `Driver Phone    : ${bk.driver_phone}`,
      `Driver License  : ${bk.license_number}`,
      "-------------------------------------------",
      `Base Rental     : ${formatINR(bk.base_amount)}`,
      `Trip Insurance  : ${formatINR(bk.insurance_amount)}`,
      `GST (18%)       : ${formatINR(bk.tax_amount)}`,
      `Total Paid      : ${formatINR(bk.total_price)}`,
      `Gateway         : ${bk.payment_method.toUpperCase()}`,
      `Payment Ref     : ${bk.razorpay_payment_id || "-"}`,
      "===========================================",
    ].join("\n");

    const blob = new Blob([receiptText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `DriveNow-Receipt-${bk.booking_code}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="lazyOnload"
      />
      <Link
        href={`/cars/${car.id}`}
        className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-400 hover:text-orange-400"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to {car.name}
      </Link>

      {/* Progress Stepper */}
      <div className="mt-6 grid grid-cols-5 gap-2">
        {STEPS.map((label, idx) => (
          <div key={label} className="space-y-1.5">
            <div
              className={`h-1.5 rounded-full transition-colors ${
                idx <= step ? "bg-orange-500" : "bg-zinc-800"
              }`}
            />
            <p
              className={`text-[11px] font-semibold ${
                idx === step
                  ? "text-orange-400"
                  : idx < step
                  ? "text-emerald-400"
                  : "text-zinc-500"
              }`}
            >
              {idx + 1}. {label}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <AnimatePresence mode="wait">
            {step === 0 && (
              <motion.div
                key="step0"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                className="rounded-3xl border border-zinc-800 bg-zinc-900/80 p-6 sm:p-8"
              >
                <h1 className="flex items-center gap-2 text-xl font-extrabold text-white">
                  <Calendar className="h-5 w-5 text-orange-500" />
                  Confirm Pickup &amp; Return Dates
                </h1>
                <p className="mt-1 text-sm text-zinc-400">
                  Hub: {car.location}
                </p>

                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                      Pickup Date
                    </label>
                    <input
                      type="date"
                      min={today}
                      value={startDate}
                      onChange={(e) => {
                        setStartDate(e.target.value);
                        if (e.target.value > endDate) setEndDate(e.target.value);
                      }}
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm text-white outline-none focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                      Return Date
                    </label>
                    <input
                      type="date"
                      min={startDate || today}
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm text-white outline-none focus:border-orange-500"
                    />
                  </div>
                </div>

                <div className="mt-6 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="rounded-xl bg-orange-500 px-6 py-3 text-sm font-bold text-white hover:bg-orange-600"
                  >
                    Continue to Driver Details
                  </button>
                </div>
              </motion.div>
            )}

            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                className="rounded-3xl border border-zinc-800 bg-zinc-900/80 p-6 sm:p-8"
              >
                <h1 className="flex items-center gap-2 text-xl font-extrabold text-white">
                  <UserIcon className="h-5 w-5 text-orange-500" />
                  Primary Driver Details
                </h1>
                <p className="mt-1 text-sm text-zinc-400">
                  Must match the driving license presented at pickup.
                </p>

                <div className="mt-6 space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                      Driver Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={driverName}
                      onChange={(e) => setDriverName(e.target.value)}
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm text-white outline-none focus:border-orange-500"
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                        Mobile Number
                      </label>
                      <input
                        type="tel"
                        required
                        value={driverPhone}
                        onChange={(e) => setDriverPhone(e.target.value)}
                        className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm text-white outline-none focus:border-orange-500"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                        Email Address
                      </label>
                      <input
                        type="email"
                        required
                        value={driverEmail}
                        onChange={(e) => setDriverEmail(e.target.value)}
                        className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm text-white outline-none focus:border-orange-500"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex justify-between">
                  <button
                    type="button"
                    onClick={() => setStep(0)}
                    className="rounded-xl border border-zinc-700 px-5 py-2.5 text-xs font-semibold text-zinc-300"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={!driverName.trim() || !driverPhone.trim()}
                    onClick={() => setStep(2)}
                    className="rounded-xl bg-orange-500 px-6 py-3 text-sm font-bold text-white hover:bg-orange-600 disabled:opacity-50"
                  >
                    Continue to License Upload
                  </button>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                className="rounded-3xl border border-zinc-800 bg-zinc-900/80 p-6 sm:p-8"
              >
                <h1 className="flex items-center gap-2 text-xl font-extrabold text-white">
                  <FileUp className="h-5 w-5 text-orange-500" />
                  Upload Driving License (KYC)
                </h1>
                <p className="mt-1 text-sm text-zinc-400">
                  Required for insurance coverage and self-drive pickup.
                </p>

                <div className="mt-6 space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                      Driving License Number
                    </label>
                    <input
                      type="text"
                      required
                      value={licenseNumber}
                      onChange={(e) => setLicenseNumber(e.target.value)}
                      placeholder="HR-26-20210045123"
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 font-mono text-sm uppercase text-white outline-none focus:border-orange-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                      Upload Front Photo / PDF of License
                    </label>
                    <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-zinc-700 bg-zinc-950/70 p-6 text-center transition hover:border-orange-500">
                      <FileUp className="h-8 w-8 text-orange-400" />
                      <span className="mt-2 text-sm font-semibold text-white">
                        {uploadingLicense
                          ? "Uploading to secure storage..."
                          : licenseFileName ||
                            "Click to upload Driving License image"}
                      </span>
                      <span className="mt-1 text-xs text-zinc-500">
                        PNG, JPG or PDF (max 5MB)
                      </span>
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        onChange={handleLicenseUpload}
                        className="hidden"
                      />
                    </label>

                    {licensePreview &&
                      licensePreview.startsWith("data:image") && (
                        <div className="mt-3 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 p-2">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={licensePreview}
                            alt="Driving License Preview"
                            className="h-36 w-full rounded-lg object-contain"
                          />
                        </div>
                      )}
                  </div>
                </div>

                <div className="mt-6 flex justify-between">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="rounded-xl border border-zinc-700 px-5 py-2.5 text-xs font-semibold text-zinc-300"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={!licenseNumber.trim() || uploadingLicense}
                    onClick={() => setStep(3)}
                    className="rounded-xl bg-orange-500 px-6 py-3 text-sm font-bold text-white hover:bg-orange-600 disabled:opacity-50"
                  >
                    Continue to Payment
                  </button>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                className="rounded-3xl border border-zinc-800 bg-zinc-900/80 p-6 sm:p-8"
              >
                <h1 className="flex items-center gap-2 text-xl font-extrabold text-white">
                  <CreditCard className="h-5 w-5 text-orange-500" />
                  Select Payment Gateway
                </h1>
                <p className="mt-1 text-sm text-zinc-400">
                  Pay securely using Razorpay (UPI / Cards / Netbanking) or
                  Stripe Checkout.
                </p>

                {/* Gateway Selector */}
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setGateway("razorpay")}
                    className={`rounded-2xl border p-4 text-left transition ${
                      gateway === "razorpay"
                        ? "border-orange-500 bg-orange-500/15"
                        : "border-zinc-800 bg-zinc-950 hover:border-zinc-700"
                    }`}
                  >
                    <p className="text-sm font-bold text-white">Razorpay</p>
                    <p className="mt-0.5 text-[11px] text-zinc-400">
                      UPI, RuPay, Cards &amp; Netbanking
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setGateway("stripe")}
                    className={`rounded-2xl border p-4 text-left transition ${
                      gateway === "stripe"
                        ? "border-orange-500 bg-orange-500/15"
                        : "border-zinc-800 bg-zinc-950 hover:border-zinc-700"
                    }`}
                  >
                    <p className="text-sm font-bold text-white">Stripe</p>
                    <p className="mt-0.5 text-[11px] text-zinc-400">
                      International Cards &amp; Apple/Google Pay
                    </p>
                  </button>
                </div>

                <div className="mt-5 rounded-2xl border border-zinc-800 bg-zinc-950 p-5 space-y-2 text-sm">
                  <div className="flex justify-between text-zinc-400">
                    <span>Driver</span>
                    <span className="font-semibold text-white">
                      {driverName} ({licenseNumber})
                    </span>
                  </div>
                  <div className="flex justify-between text-zinc-400">
                    <span>Duration</span>
                    <span className="font-semibold text-white">
                      {startDate} → {endDate} ({pricing.days} days)
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-zinc-800 pt-2 text-base font-extrabold text-white">
                    <span>Amount Due</span>
                    <span className="text-orange-400">
                      {formatINR(pricing.totalPrice)}
                    </span>
                  </div>
                </div>

                {paymentError && (
                  <div className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
                    {paymentError}
                  </div>
                )}

                <div className="mt-6 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="rounded-xl border border-zinc-700 px-5 py-2.5 text-xs font-semibold text-zinc-300"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={paymentLoading}
                    onClick={handleStartPayment}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-orange-500/25 hover:from-orange-600 hover:to-orange-700"
                  >
                    <Lock className="h-4 w-4" />
                    {paymentLoading
                      ? `Initializing ${gateway === "stripe" ? "Stripe" : "Razorpay"}...`
                      : `Pay ${formatINR(pricing.totalPrice)} via ${
                          gateway === "stripe" ? "Stripe" : "Razorpay"
                        }`}
                  </button>
                </div>
              </motion.div>
            )}

            {step === 4 && confirmedBooking && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="rounded-3xl border border-emerald-500/40 bg-zinc-900/90 p-8 text-center"
              >
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
                  <CheckCircle2 className="h-9 w-9" />
                </div>
                <span className="mt-4 inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  Payment Verified &amp; Booking Confirmed
                </span>
                <h1 className="mt-3 text-2xl font-extrabold text-white sm:text-3xl">
                  Booking ID: {confirmedBooking.booking_code}
                </h1>
                <p className="mt-2 text-sm text-zinc-400">
                  Your {car.name} is reserved at {car.location} from{" "}
                  <strong className="text-white">
                    {confirmedBooking.start_date}
                  </strong>{" "}
                  to{" "}
                  <strong className="text-white">
                    {confirmedBooking.end_date}
                  </strong>
                  .
                </p>

                <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-950 p-5 text-left text-xs space-y-2">
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Payment Gateway</span>
                    <span className="font-semibold uppercase text-zinc-200">
                      {confirmedBooking.payment_method}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Transaction ID</span>
                    <span className="font-mono text-zinc-200">
                      {confirmedBooking.razorpay_payment_id}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Driver</span>
                    <span className="text-zinc-200">
                      {confirmedBooking.driver_name} (
                      {confirmedBooking.license_number})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Total Paid</span>
                    <span className="font-bold text-orange-400">
                      {formatINR(confirmedBooking.total_price)}
                    </span>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => downloadReceipt(confirmedBooking)}
                    className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-950 px-5 py-3 text-sm font-semibold text-white hover:border-orange-500"
                  >
                    <Download className="h-4 w-4 text-orange-400" />
                    Download Receipt
                  </button>
                  <Link
                    href="/bookings"
                    className="rounded-xl bg-orange-500 px-6 py-3 text-sm font-bold text-white hover:bg-orange-600"
                  >
                    View My Trips
                  </Link>
                  <Link
                    href="/cars"
                    className="rounded-xl border border-zinc-700 bg-zinc-950 px-6 py-3 text-sm font-semibold text-zinc-200"
                  >
                    Browse More Cars
                  </Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Summary Sidebar */}
        <div className="lg:col-span-4">
          <div className="rounded-3xl border border-zinc-800 bg-zinc-900/80 p-5">
            <div className="relative h-40 overflow-hidden rounded-2xl bg-zinc-950">
              <Image
                src={car.image}
                alt={car.name}
                fill
                className="object-cover"
              />
            </div>
            <h2 className="mt-4 text-lg font-bold text-white">{car.name}</h2>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-zinc-400">
              <MapPin className="h-3.5 w-3.5 text-orange-500" />
              {car.location}
            </p>

            <div className="mt-5 space-y-2.5 border-t border-zinc-800 pt-4 text-xs">
              <div className="flex justify-between text-zinc-300">
                <span>
                  {formatINR(pricing.pricePerDay)} × {pricing.days} days
                </span>
                <span>{formatINR(pricing.baseAmount)}</span>
              </div>
              <div className="flex justify-between text-zinc-300">
                <span>Trip Shield Insurance</span>
                <span>{formatINR(pricing.insuranceAmount)}</span>
              </div>
              <div className="flex justify-between text-zinc-300">
                <span>GST &amp; Taxes (18%)</span>
                <span>{formatINR(pricing.taxAmount)}</span>
              </div>
              <div className="flex justify-between border-t border-zinc-800 pt-3 text-sm font-extrabold text-white">
                <span>Total</span>
                <span className="text-orange-400">
                  {formatINR(pricing.totalPrice)}
                </span>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-500/10 p-3 text-[11px] text-emerald-300">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              Zero-liability coverage &amp; 24/7 Gurugram roadside support
              included.
            </div>
          </div>
        </div>
      </div>

      {/* Sandbox Payment Modal (Razorpay / Stripe) */}
      {sandboxModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md overflow-hidden rounded-3xl border border-zinc-700 bg-zinc-900 shadow-2xl"
          >
            <div className="bg-gradient-to-r from-orange-500 to-orange-600 p-5 text-white">
              <p className="text-xs font-semibold uppercase tracking-wider opacity-90">
                {gateway === "stripe"
                  ? "Stripe Test Checkout"
                  : "Razorpay Test Checkout"}
              </p>
              <h3 className="mt-1 text-xl font-extrabold">
                DriveNow Rentals • {formatINR(pricing.totalPrice)}
              </h3>
              <p className="mt-0.5 font-mono text-[11px] opacity-85">
                Ref: {sandboxOrderId}
              </p>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Select Payment Method
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(["UPI", "Card", "Netbanking"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setSandboxMethod(m)}
                    className={`rounded-xl border py-2.5 text-xs font-bold transition ${
                      sandboxMethod === m
                        ? "border-orange-500 bg-orange-500/15 text-orange-400"
                        : "border-zinc-800 bg-zinc-950 text-zinc-400"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>

              <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3.5 text-xs text-zinc-400">
                {sandboxMethod === "UPI" &&
                  "Instant UPI via GPay / PhonePe / Paytm (Test Mode)"}
                {sandboxMethod === "Card" &&
                  "Visa / Mastercard / RuPay ending 4242 (Test Mode)"}
                {sandboxMethod === "Netbanking" &&
                  "HDFC / ICICI / SBI Corporate Netbanking (Test Mode)"}
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSandboxModalOpen(false)}
                  className="rounded-xl border border-zinc-700 px-4 py-2.5 text-xs font-semibold text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={paymentLoading}
                  onClick={handleSandboxPaySuccess}
                  className="flex-1 rounded-xl bg-emerald-500 py-2.5 text-sm font-bold text-zinc-950 hover:bg-emerald-400"
                >
                  {paymentLoading
                    ? "Verifying..."
                    : `Simulate Pay ${formatINR(pricing.totalPrice)}`}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}

export default function BookingPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-zinc-400">
          Loading booking checkout...
        </div>
      }
    >
      <BookingFlowContent />
    </Suspense>
  );
}
