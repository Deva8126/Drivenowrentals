"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  Search,
  MapPin,
  Calendar,
  CarFront,
  ShieldCheck,
  Headphones,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Star,
  ArrowRight,
  Sparkles,
  FileCheck2,
  KeyRound,
  Fuel,
  Users,
  Settings2,
} from "lucide-react";
import { useDriveNow } from "@/components/DriveNowProvider";
import { GURUGRAM_LOCATIONS } from "@/data/mockData";
import { formatINR, getOffsetDateString } from "@/lib/pricing";

export default function HomePage() {
  const router = useRouter();
  const { cars } = useDriveNow();

  const [today] = useState(() => getOffsetDateString(0));
  const [location, setLocation] = useState("All Gurugram Hubs");
  const [pickupDate, setPickupDate] = useState(() => getOffsetDateString(0));
  const [returnDate, setReturnDate] = useState(() => getOffsetDateString(2));
  const [carType, setCarType] = useState("All");
  const [carouselIndex, setCarouselIndex] = useState(0);

  const popularCars = useMemo(() => {
    return cars
      .filter((c) => c.approved)
      .sort((a, b) => b.rating - a.rating || b.reviews_count - a.reviews_count)
      .slice(0, 8);
  }, [cars]);

  const visibleCount = 3;
  const maxIndex = Math.max(0, popularCars.length - visibleCount);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (location !== "All Gurugram Hubs") params.set("location", location);
    if (carType !== "All") params.set("type", carType);
    if (pickupDate) params.set("start", pickupDate);
    if (returnDate) params.set("end", returnDate);
    router.push(`/cars?${params.toString()}`);
  };

  return (
    <div className="overflow-x-hidden">
      {/* HERO SECTION */}
      <section className="relative isolate border-b border-zinc-800/80 bg-zinc-950 pb-20 pt-14 sm:pt-20">
        {/* Ambient orange glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -z-10 h-[420px] w-[780px] -translate-x-1/2 rounded-full bg-orange-500/15 blur-[130px]"
        />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Hero Copy */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-7"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-3.5 py-1.5 text-xs font-semibold text-orange-400">
                <Sparkles className="h-3.5 w-3.5" />
                Gurugram&apos;s #1 Self-Drive &amp; Peer-to-Peer Fleet
              </div>

              <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
                Drive Your Way Across{" "}
                <span className="bg-gradient-to-r from-orange-400 to-amber-400 bg-clip-text text-transparent">
                  Gurugram
                </span>
              </h1>

              <p className="mt-4 max-w-2xl text-base leading-relaxed text-zinc-400 sm:text-lg">
                Instant self-drive bookings from Cyber Hub to Golf Course Road.
                Pick from verified Swifts, Cretas, Thars, Innovas, and Tata EVs
                with zero hidden charges and comprehensive insurance.
              </p>

              {/* Quick Trust Numbers */}
              <div className="mt-7 flex flex-wrap gap-6 text-sm">
                <div>
                  <span className="text-2xl font-extrabold text-white">12+</span>
                  <p className="text-xs text-zinc-400">Gurugram Pickup Hubs</p>
                </div>
                <div className="h-10 w-px bg-zinc-800" />
                <div>
                  <span className="text-2xl font-extrabold text-white">
                    4.8★
                  </span>
                  <p className="text-xs text-zinc-400">Average Fleet Rating</p>
                </div>
                <div className="h-10 w-px bg-zinc-800" />
                <div>
                  <span className="text-2xl font-extrabold text-orange-400">
                    ₹1,650
                  </span>
                  <p className="text-xs text-zinc-400">Starting Per Day</p>
                </div>
              </div>
            </motion.div>

            {/* Hero Showcase Image */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="relative lg:col-span-5"
            >
              <div className="relative h-72 overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900 shadow-2xl sm:h-80">
                <Image
                  src="https://images.unsplash.com/photo-1575090536203-2a6193126514?auto=format&fit=crop&w=1200&q=80"
                  alt="DriveNow Rentals Featured SUV in Gurugram"
                  fill
                  priority
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/20 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between rounded-2xl border border-zinc-800/90 bg-zinc-950/85 p-3.5 backdrop-blur-md">
                  <div>
                    <p className="text-xs font-semibold text-orange-400">
                      MOST BOOKED THIS WEEK
                    </p>
                    <p className="text-sm font-bold text-white">
                      Hyundai Creta SX(O) • Golf Course Rd
                    </p>
                  </div>
                  <Link
                    href="/cars/car-creta"
                    className="rounded-xl bg-orange-500 px-3 py-2 text-xs font-semibold text-white hover:bg-orange-600"
                  >
                    ₹3,200/day
                  </Link>
                </div>
              </div>
            </motion.div>
          </div>

          {/* SEARCH BAR CARD */}
          <motion.form
            onSubmit={handleSearch}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.18 }}
            className="mt-12 rounded-3xl border border-zinc-800 bg-zinc-900/90 p-4 shadow-2xl shadow-black/50 backdrop-blur-xl sm:p-6"
          >
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {/* Location */}
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  <MapPin className="h-3.5 w-3.5 text-orange-500" />
                  Location
                </label>
                <select
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-3 text-sm text-white outline-none transition focus:border-orange-500"
                >
                  <option value="All Gurugram Hubs">All Gurugram Hubs</option>
                  {GURUGRAM_LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>

              {/* Pickup Date */}
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  <Calendar className="h-3.5 w-3.5 text-orange-500" />
                  Pickup Date
                </label>
                <input
                  type="date"
                  min={today}
                  value={pickupDate}
                  onChange={(e) => setPickupDate(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-orange-500"
                />
              </div>

              {/* Return Date */}
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  <Calendar className="h-3.5 w-3.5 text-orange-500" />
                  Return Date
                </label>
                <input
                  type="date"
                  min={pickupDate || today}
                  value={returnDate}
                  onChange={(e) => setReturnDate(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-orange-500"
                />
              </div>

              {/* Car Type */}
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  <CarFront className="h-3.5 w-3.5 text-orange-500" />
                  Car Type
                </label>
                <select
                  value={carType}
                  onChange={(e) => setCarType(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-3 text-sm text-white outline-none transition focus:border-orange-500"
                >
                  <option value="All">All Types</option>
                  <option value="Hatchback">Hatchback</option>
                  <option value="SUV">SUV</option>
                  <option value="MPV">MPV (7-Seater)</option>
                  <option value="EV">Electric (EV)</option>
                </select>
              </div>

              {/* Search CTA */}
              <div className="flex items-end">
                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-orange-500/25 transition hover:from-orange-600 hover:to-orange-700"
                >
                  <Search className="h-4 w-4" />
                  Search Cars
                </button>
              </div>
            </div>
          </motion.form>
        </div>
      </section>

      {/* POPULAR CARS CAROUSEL */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-orange-500">
              Top Rated Fleet
            </span>
            <h2 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
              Popular Cars in Gurugram
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCarouselIndex((i) => Math.max(0, i - 1))}
              disabled={carouselIndex === 0}
              className="rounded-xl border border-zinc-800 bg-zinc-900 p-2.5 text-zinc-200 transition hover:border-orange-500 disabled:opacity-40"
              aria-label="Previous cars"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setCarouselIndex((i) => Math.min(maxIndex, i + 1))}
              disabled={carouselIndex >= maxIndex}
              className="rounded-xl border border-zinc-800 bg-zinc-900 p-2.5 text-zinc-200 transition hover:border-orange-500 disabled:opacity-40"
              aria-label="Next cars"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <Link
              href="/cars"
              className="ml-2 inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-xs font-semibold text-orange-400 transition hover:border-orange-500"
            >
              View All ({cars.filter((c) => c.approved).length})
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Carousel Viewport */}
        <div className="mt-8 overflow-hidden">
          <motion.div
            animate={{ x: `-${carouselIndex * 34}%` }}
            transition={{ type: "spring", stiffness: 260, damping: 30 }}
            className="grid auto-cols-[88%] grid-flow-col gap-5 sm:auto-cols-[48%] lg:auto-cols-[32%]"
          >
            {popularCars.map((car) => (
              <div
                key={car.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/75 transition hover:border-orange-500/50"
              >
                <Link
                  href={`/cars/${car.id}`}
                  className="relative h-48 overflow-hidden bg-zinc-950"
                >
                  <Image
                    src={car.image}
                    alt={car.name}
                    fill
                    sizes="(max-width: 768px) 90vw, 33vw"
                    className="object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-transparent to-transparent" />
                  <div className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-zinc-950/85 px-2.5 py-1 text-xs font-semibold text-amber-400 backdrop-blur">
                    <Star className="h-3.5 w-3.5 fill-amber-400" />
                    {car.rating.toFixed(1)}
                  </div>
                  <div className="absolute bottom-3 left-3 rounded-md bg-orange-500 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                    {car.car_type}
                  </div>
                </Link>

                <div className="flex flex-1 flex-col p-4">
                  <Link
                    href={`/cars/${car.id}`}
                    className="text-base font-bold text-white group-hover:text-orange-400"
                  >
                    {car.name}
                  </Link>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-zinc-400">
                    <MapPin className="h-3.5 w-3.5 text-orange-500" />
                    {car.location}
                  </p>

                  <div className="mt-3 flex items-center gap-3 text-xs text-zinc-300">
                    <span className="flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-orange-400" />
                      {car.seats}
                    </span>
                    <span className="flex items-center gap-1">
                      <Fuel className="h-3.5 w-3.5 text-orange-400" />
                      {car.fuel}
                    </span>
                    <span className="flex items-center gap-1">
                      <Settings2 className="h-3.5 w-3.5 text-orange-400" />
                      {car.transmission}
                    </span>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-zinc-800 pt-3">
                    <div>
                      <span className="text-lg font-extrabold text-white">
                        {formatINR(car.price_per_day)}
                      </span>
                      <span className="text-xs text-zinc-400"> / day</span>
                    </div>
                    <Link
                      href={`/cars/${car.id}`}
                      className="rounded-xl bg-orange-500 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-orange-600"
                    >
                      Book Now
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* WHY CHOOSE US */}
      <section className="border-y border-zinc-800/80 bg-zinc-900/35 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-orange-500">
              DriveNow Advantage
            </span>
            <h2 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
              Why Choose DriveNow Rentals?
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                icon: ShieldCheck,
                title: "Comprehensive Insurance",
                desc: "Every trip includes built-in damage protection and zero-liability coverage on highways and city roads.",
              },
              {
                icon: Headphones,
                title: "24/7 Roadside Support",
                desc: "Instant Gurugram & NCR dispatch team for flat tyres, battery jumps, or emergency replacement cars anytime.",
              },
              {
                icon: BadgeCheck,
                title: "100% Verified Cars & Owners",
                desc: "Every host and vehicle passes RC verification, 35-point safety inspection, and FASTag readiness checks.",
              },
            ].map((item, i) => (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="rounded-2xl border border-zinc-800 bg-zinc-950/70 p-6 transition hover:border-orange-500/40"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500/15 text-orange-400">
                  <item.icon className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  {item.desc}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS - 3 STEPS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-orange-500">
            Simple &amp; Fast
          </span>
          <h2 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
            How It Works in 3 Easy Steps
          </h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            {
              step: "01",
              icon: Search,
              title: "Search & Select Your Car",
              desc: "Filter by Gurugram hub, budget, fuel type, or 7-seaters and inspect real photos & verified reviews.",
            },
            {
              step: "02",
              icon: FileCheck2,
              title: "Upload License & Pay via Razorpay",
              desc: "Enter driver details, upload your driving license once, and complete checkout securely in seconds.",
            },
            {
              step: "03",
              icon: KeyRound,
              title: "Pick Up Keys & Hit the Road",
              desc: "Meet the verified owner at your selected Gurugram hub or opt for doorstep delivery and enjoy your drive.",
            },
          ].map((item, idx) => (
            <motion.div
              key={item.step}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.1 }}
              className="relative rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6"
            >
              <span className="absolute right-5 top-4 text-4xl font-black text-zinc-800/80">
                {item.step}
              </span>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-500 text-white shadow-lg shadow-orange-500/20">
                <item.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-white">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                {item.desc}
              </p>
            </motion.div>
          ))}
        </div>

        {/* Owner CTA Banner */}
        <div className="mt-14 flex flex-col items-start justify-between gap-6 rounded-3xl border border-orange-500/30 bg-gradient-to-r from-orange-500/15 via-zinc-900 to-zinc-900 p-8 sm:flex-row sm:items-center">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-orange-400">
              For Car Owners
            </span>
            <h3 className="mt-1 text-2xl font-extrabold text-white">
              Turn Your Idle Car into Monthly Income
            </h3>
            <p className="mt-1.5 text-sm text-zinc-300">
              List your vehicle in 2 minutes, approve bookings on your schedule,
              and track Razorpay payouts live.
            </p>
          </div>
          <Link
            href="/owner"
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-orange-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-orange-500/25 transition hover:bg-orange-600"
          >
            Open Owner Hub
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
