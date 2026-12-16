"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Fuel,
  Gauge,
  MapPin,
  Phone,
  Settings2,
  ShieldCheck,
  Snowflake,
  Star,
  User as UserIcon,
  Users,
  AlertTriangle,
} from "lucide-react";
import { useDriveNow } from "@/components/DriveNowProvider";
import BookingCalendar from "@/components/BookingCalendar";
import {
  calculatePriceBreakdown,
  formatINR,
  getOffsetDateString,
} from "@/lib/pricing";

function CarDetailContent() {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { cars, reviews, bookings, currentUser, addReview } = useDriveNow();

  const car = useMemo(() => cars.find((c) => c.id === id), [cars, id]);
  const carReviews = useMemo(
    () => reviews.filter((r) => r.car_id === id),
    [reviews, id]
  );

  const [today] = useState(() => getOffsetDateString(0));
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [startDate, setStartDate] = useState(
    () => searchParams.get("start") || getOffsetDateString(0)
  );
  const [endDate, setEndDate] = useState(
    () => searchParams.get("end") || getOffsetDateString(2)
  );

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSubmitted, setReviewSubmitted] = useState(false);

  const existingCarBookings = useMemo(
    () =>
      bookings.filter(
        (b) =>
          b.car_id === id &&
          (b.status === "confirmed" || b.status === "pending")
      ),
    [bookings, id]
  );

  const hasDateConflict = useMemo(() => {
    if (!startDate || !endDate) return false;
    return existingCarBookings.some(
      (b) => startDate <= b.end_date && endDate >= b.start_date
    );
  }, [existingCarBookings, startDate, endDate]);

  if (!car) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-white">Car Not Found</h1>
        <p className="mt-2 text-sm text-zinc-400">
          This listing may have been removed or is unavailable.
        </p>
        <Link
          href="/cars"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Browse Cars
        </Link>
      </div>
    );
  }

  const gallery = car.images?.length ? car.images : [car.image];
  const pricing = calculatePriceBreakdown(
    car.price_per_day,
    startDate,
    endDate
  );

  const handleProceedToBook = () => {
    const params = new URLSearchParams({
      start: startDate,
      end: endDate,
    });
    router.push(`/book/${car.id}?${params.toString()}`);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewComment.trim()) return;
    await addReview({
      car_id: car.id,
      user_id: currentUser?.id || "u-cust-1",
      user_name: currentUser?.name || "Verified Renter",
      rating: reviewRating,
      comment: reviewComment.trim(),
    });
    setReviewComment("");
    setReviewSubmitted(true);
    setTimeout(() => setReviewSubmitted(false), 3000);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/cars"
        className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-400 transition hover:text-orange-400"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Gurugram Fleet
      </Link>

      <div className="mt-5 grid gap-8 lg:grid-cols-12">
        {/* LEFT COLUMN: GALLERY + SPECS + OWNER + REVIEWS */}
        <div className="space-y-8 lg:col-span-8">
          {/* Image Gallery */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900"
          >
            <div className="relative h-72 w-full bg-zinc-950 sm:h-[420px]">
              <Image
                src={gallery[activeImageIdx] || car.image}
                alt={car.name}
                fill
                priority
                className="object-cover"
              />
              <div className="absolute left-4 top-4 flex items-center gap-2">
                <span className="rounded-full bg-orange-500 px-3 py-1 text-xs font-bold uppercase text-white">
                  {car.brand} • {car.model_year}
                </span>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold backdrop-blur-md ${
                    car.available
                      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                      : "bg-red-500/20 text-red-300 border border-red-500/40"
                  }`}
                >
                  {car.available ? "Available Now" : "Currently Booked"}
                </span>
              </div>
            </div>

            {gallery.length > 1 && (
              <div className="grid grid-cols-3 gap-3 border-t border-zinc-800 p-3 sm:grid-cols-4">
                {gallery.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`relative h-20 overflow-hidden rounded-xl border-2 transition ${
                      activeImageIdx === idx
                        ? "border-orange-500"
                        : "border-transparent opacity-70 hover:opacity-100"
                    }`}
                  >
                    <Image
                      src={imgUrl}
                      alt={`${car.name} view ${idx + 1}`}
                      fill
                      className="object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </motion.div>

          {/* Title & Location */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
                {car.name}
              </h1>
              <p className="mt-1.5 flex items-center gap-1.5 text-sm text-zinc-400">
                <MapPin className="h-4 w-4 text-orange-500" />
                Pickup Hub: <strong className="text-zinc-200">{car.location}</strong>
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-900 px-4 py-2.5">
              <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
              <span className="text-lg font-extrabold text-white">
                {car.rating.toFixed(1)}
              </span>
              <span className="text-xs text-zinc-400">
                ({car.reviews_count} trips)
              </span>
            </div>
          </div>

          {/* Specifications Grid */}
          <div className="rounded-3xl border border-zinc-800 bg-zinc-900/60 p-6">
            <h2 className="text-base font-bold text-white">
              Vehicle Specifications
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-5">
              {[
                { icon: Gauge, label: "Mileage", value: car.mileage },
                { icon: Fuel, label: "Fuel", value: car.fuel },
                { icon: Settings2, label: "Gearbox", value: car.transmission },
                { icon: Users, label: "Capacity", value: `${car.seats} Seats` },
                {
                  icon: Snowflake,
                  label: "Climate",
                  value: car.ac ? "Dual AC" : "Standard",
                },
              ].map((spec) => (
                <div
                  key={spec.label}
                  className="rounded-2xl border border-zinc-800 bg-zinc-950/70 p-3.5"
                >
                  <spec.icon className="h-4 w-4 text-orange-400" />
                  <p className="mt-2 text-[11px] uppercase tracking-wider text-zinc-500">
                    {spec.label}
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-white">
                    {spec.value}
                  </p>
                </div>
              ))}
            </div>

            {car.features?.length > 0 && (
              <div className="mt-6 border-t border-zinc-800 pt-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Included Features
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {car.features.map((feat) => (
                    <span
                      key={feat}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-200"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-orange-400" />
                      {feat}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Owner Details */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-zinc-800 bg-zinc-900/60 p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-500/15 text-orange-400">
                <UserIcon className="h-7 w-7" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-white">
                    Hosted by {car.owner_name || "DriveNow Partner"}
                  </h3>
                  {car.owner_verified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Verified Owner
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-zinc-400">
                  100% RC &amp; Insurance Checked • Responds in ~10 mins
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2 text-xs font-semibold text-zinc-200">
              <Phone className="h-3.5 w-3.5 text-orange-400" />
              {car.owner_phone || "+91 98104 77621"}
            </div>
          </div>

          {/* Reviews Section */}
          <div className="rounded-3xl border border-zinc-800 bg-zinc-900/60 p-6">
            <h2 className="text-lg font-bold text-white">
              Customer Reviews ({carReviews.length})
            </h2>

            <div className="mt-4 space-y-4">
              {carReviews.length === 0 ? (
                <p className="text-sm text-zinc-400">
                  No written reviews yet. Be the first to review after your
                  trip!
                </p>
              ) : (
                carReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-2xl border border-zinc-800 bg-zinc-950/70 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-white">
                        {rev.user_name}
                      </span>
                      <div className="flex items-center gap-1 text-xs font-semibold text-amber-400">
                        <Star className="h-3.5 w-3.5 fill-amber-400" />
                        {rev.rating}.0
                      </div>
                    </div>
                    <p className="mt-2 text-sm text-zinc-300">{rev.comment}</p>
                    <p className="mt-2 text-[11px] text-zinc-500">
                      {new Date(rev.created_at).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={handleSubmitReview}
              className="mt-6 border-t border-zinc-800 pt-5"
            >
              <h3 className="text-sm font-bold text-white">Write a Review</h3>
              <div className="mt-3 flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    className="p-1"
                    aria-label={`Rate ${star} stars`}
                  >
                    <Star
                      className={`h-5 w-5 ${
                        star <= reviewRating
                          ? "fill-amber-400 text-amber-400"
                          : "text-zinc-600"
                      }`}
                    />
                  </button>
                ))}
              </div>
              <textarea
                rows={3}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share how the car drove in Gurugram..."
                className="mt-3 w-full rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-sm text-white outline-none focus:border-orange-500"
              />
              <div className="mt-3 flex items-center justify-between">
                {reviewSubmitted ? (
                  <span className="text-xs font-medium text-emerald-400">
                    Review added! Thank you.
                  </span>
                ) : (
                  <span />
                )}
                <button
                  type="submit"
                  className="rounded-xl bg-zinc-800 px-4 py-2 text-xs font-semibold text-white transition hover:bg-orange-500"
                >
                  Post Review
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* RIGHT COLUMN: INTERACTIVE BOOKING CALENDAR & PRICE BREAKDOWN */}
        <div className="lg:col-span-4">
          <div className="sticky top-24 rounded-3xl border border-zinc-800 bg-zinc-900/90 p-6 shadow-2xl">
            <div className="flex items-baseline justify-between border-b border-zinc-800 pb-4">
              <div>
                <span className="text-3xl font-extrabold text-white">
                  {formatINR(car.price_per_day)}
                </span>
                <span className="text-sm text-zinc-400"> / day</span>
              </div>
              <span className="text-xs font-semibold text-emerald-400">
                Unlimited KMs
              </span>
            </div>

            {/* Interactive Visual Calendar */}
            <div className="mt-4">
              <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                <Calendar className="h-3.5 w-3.5 text-orange-500" />
                Select Dates on Calendar
              </label>
              <BookingCalendar
                startDate={startDate}
                endDate={endDate}
                minDate={today}
                existingBookings={existingCarBookings}
                onChangeDates={(s, e) => {
                  setStartDate(s);
                  setEndDate(e);
                }}
              />
            </div>

            {/* Quick Date Inputs */}
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                  Pickup
                </label>
                <input
                  type="date"
                  min={today}
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    if (e.target.value > endDate) setEndDate(e.target.value);
                  }}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-white outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                  Return
                </label>
                <input
                  type="date"
                  min={startDate || today}
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-white outline-none focus:border-orange-500"
                />
              </div>
            </div>

            {hasDateConflict && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-300">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Selected dates overlap an existing booking. Please choose
                  available dates.
                </span>
              </div>
            )}

            {/* Price Breakdown */}
            <div className="mt-5 space-y-2.5 rounded-2xl border border-zinc-800 bg-zinc-950/70 p-4 text-sm">
              <div className="flex justify-between text-zinc-300">
                <span>
                  Rental ({formatINR(pricing.pricePerDay)} × {pricing.days}{" "}
                  {pricing.days === 1 ? "day" : "days"})
                </span>
                <span className="font-semibold text-white">
                  {formatINR(pricing.baseAmount)}
                </span>
              </div>
              <div className="flex justify-between text-zinc-300">
                <span>Trip Shield Insurance</span>
                <span className="font-semibold text-white">
                  {formatINR(pricing.insuranceAmount)}
                </span>
              </div>
              <div className="flex justify-between text-zinc-300">
                <span>Taxes &amp; GST (18%)</span>
                <span className="font-semibold text-white">
                  {formatINR(pricing.taxAmount)}
                </span>
              </div>
              <div className="flex justify-between border-t border-zinc-800 pt-3 text-base font-extrabold text-white">
                <span>Total Payable</span>
                <span className="text-orange-400">
                  {formatINR(pricing.totalPrice)}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={!car.available || hasDateConflict}
              onClick={handleProceedToBook}
              className="mt-5 w-full rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-orange-500/25 transition hover:from-orange-600 hover:to-orange-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {!car.available
                ? "Currently Unavailable"
                : hasDateConflict
                ? "Dates Overlap Existing Trip"
                : "Book Now & Upload License"}
            </button>

            <p className="mt-3 text-center text-[11px] text-zinc-500">
              Free cancellation up to 6 hours before pickup. Secured by Razorpay.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CarDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-16 text-center text-sm text-zinc-400">
          Loading vehicle details...
        </div>
      }
    >
      <CarDetailContent />
    </Suspense>
  );
}
