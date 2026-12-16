"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  Calendar,
  MapPin,
  CreditCard,
  CarFront,
  XCircle,
  Download,
  ShieldCheck,
  Edit3,
  Check,
} from "lucide-react";
import { useDriveNow } from "@/components/DriveNowProvider";
import { formatINR } from "@/lib/pricing";
import { Booking } from "@/types";

export default function MyBookingsPage() {
  const { bookings, currentUser, updateBookingStatus, updateProfile } =
    useDriveNow();

  const [editingProfile, setEditingProfile] = useState(false);
  const [phoneInput, setPhoneInput] = useState(currentUser?.phone || "");
  const [licenseInput, setLicenseInput] = useState(currentUser?.license || "");

  const myBookings = currentUser
    ? currentUser.role === "admin"
      ? bookings
      : bookings.filter((b) => b.user_id === currentUser.id)
    : bookings;

  const downloadReceipt = (bk: Booking) => {
    const text = [
      "DRIVENOW RENTALS - TRIP RECEIPT",
      `Booking ID  : ${bk.booking_code}`,
      `Car         : ${bk.car_name}`,
      `Location    : ${bk.car_location}`,
      `Dates       : ${bk.start_date} to ${bk.end_date} (${bk.days} days)`,
      `Driver      : ${bk.driver_name} (${bk.license_number})`,
      `Total Paid  : ${formatINR(bk.total_price)} via ${bk.payment_method.toUpperCase()}`,
      `Payment Ref : ${bk.razorpay_payment_id || "-"}`,
      `Status      : ${bk.status.toUpperCase()}`,
    ].join("\n");

    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `DriveNow-${bk.booking_code}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile({
      phone: phoneInput,
      license: licenseInput,
    });
    setEditingProfile(false);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Driver Profile & KYC Card */}
      {currentUser && (
        <div className="mb-8 rounded-3xl border border-zinc-800 bg-zinc-900/75 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-extrabold text-white">
                  {currentUser.name}
                </h2>
                {currentUser.verified ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    KYC Verified
                  </span>
                ) : (
                  <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                    KYC Pending
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-zinc-400">
                {currentUser.email} • {currentUser.phone || "Add phone"} • DL:{" "}
                <span className="font-mono text-zinc-200">
                  {currentUser.license || "Not added"}
                </span>
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setPhoneInput(currentUser.phone || "");
                setLicenseInput(currentUser.license || "");
                setEditingProfile((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2 text-xs font-semibold text-zinc-200 hover:border-orange-500"
            >
              <Edit3 className="h-3.5 w-3.5 text-orange-400" />
              {editingProfile ? "Cancel" : "Update Phone / License"}
            </button>
          </div>

          {editingProfile && (
            <form
              onSubmit={handleSaveProfile}
              className="mt-4 grid gap-3 border-t border-zinc-800 pt-4 sm:grid-cols-3"
            >
              <input
                type="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="Phone (+91 ...)"
                className="rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs text-white outline-none focus:border-orange-500"
              />
              <input
                type="text"
                value={licenseInput}
                onChange={(e) => setLicenseInput(e.target.value)}
                placeholder="Driving License Number"
                className="rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 font-mono text-xs uppercase text-white outline-none focus:border-orange-500"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white hover:bg-orange-600"
              >
                <Check className="h-3.5 w-3.5" />
                Save Profile
              </button>
            </form>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
            My Trips &amp; Bookings
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Track pickup dates, payment receipts, and booking confirmations.
          </p>
        </div>
        <Link
          href="/cars"
          className="rounded-xl bg-orange-500 px-4 py-2.5 text-xs font-bold text-white hover:bg-orange-600"
        >
          Book Another Car
        </Link>
      </div>

      {myBookings.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-zinc-800 bg-zinc-900/50 p-12 text-center">
          <CarFront className="mx-auto h-10 w-10 text-zinc-600" />
          <p className="mt-3 text-lg font-bold text-white">No bookings yet</p>
          <p className="mt-1 text-sm text-zinc-400">
            Find your ideal self-drive ride in Gurugram to get started.
          </p>
          <Link
            href="/cars"
            className="mt-5 inline-block rounded-xl bg-orange-500 px-5 py-2.5 text-xs font-bold text-white"
          >
            Browse Cars
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {myBookings.map((bk, idx) => (
            <motion.div
              key={bk.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="flex flex-col gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/75 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-4">
                <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-xl bg-zinc-950">
                  <Image
                    src={
                      bk.car_image ||
                      "https://images.unsplash.com/photo-1575090536203-2a6193126514?auto=format&fit=crop&w=1200&q=80"
                    }
                    alt={bk.car_name || "Car"}
                    fill
                    className="object-cover"
                  />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-orange-400">
                      {bk.booking_code}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                        bk.status === "confirmed" || bk.status === "completed"
                          ? "bg-emerald-500/15 text-emerald-300"
                          : bk.status === "pending"
                          ? "bg-amber-500/15 text-amber-300"
                          : "bg-red-500/15 text-red-300"
                      }`}
                    >
                      {bk.status}
                    </span>
                  </div>
                  <Link
                    href={`/cars/${bk.car_id}`}
                    className="mt-1 block text-base font-bold text-white hover:text-orange-400"
                  >
                    {bk.car_name}
                  </Link>
                  <div className="mt-1 flex flex-wrap gap-3 text-xs text-zinc-400">
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-orange-500" />
                      {bk.car_location}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-orange-500" />
                      {bk.start_date} → {bk.end_date} ({bk.days}d)
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 pt-3 sm:border-t-0 sm:pt-0">
                <div className="text-right">
                  <p className="text-lg font-extrabold text-white">
                    {formatINR(bk.total_price)}
                  </p>
                  <p className="flex items-center justify-end gap-1 text-[11px] text-emerald-400">
                    <CreditCard className="h-3 w-3" />
                    {bk.payment_status.toUpperCase()} ({bk.payment_method})
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => downloadReceipt(bk)}
                  className="inline-flex items-center gap-1 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-semibold text-zinc-200 hover:border-orange-500"
                >
                  <Download className="h-3.5 w-3.5 text-orange-400" />
                  Receipt
                </button>

                {(bk.status === "pending" || bk.status === "confirmed") && (
                  <button
                    type="button"
                    onClick={() => updateBookingStatus(bk.id, "cancelled")}
                    className="inline-flex items-center gap-1 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/20"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Cancel
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
