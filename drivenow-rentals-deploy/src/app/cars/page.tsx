"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  Search,
  SlidersHorizontal,
  X,
  RotateCcw,
  ArrowUpDown,
  MapPin,
  Calendar,
} from "lucide-react";
import { useDriveNow } from "@/components/DriveNowProvider";
import CarCard from "@/components/CarCard";
import { GURUGRAM_LOCATIONS } from "@/data/mockData";
import { formatINR } from "@/lib/pricing";

const BRANDS = ["All", "Maruti", "Hyundai", "Mahindra", "Tata", "Kia", "Toyota"];
const FUELS = ["All", "Petrol", "Diesel", "EV"];
const TRANSMISSIONS = ["All", "Auto", "Manual"];
const SEATS_OPTIONS = ["All", "4", "5", "7"];

function BrowseCarsContent() {
  const searchParams = useSearchParams();
  const { cars, bookings } = useDriveNow();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLocation, setSelectedLocation] = useState(
    searchParams.get("location") || "All"
  );
  const [selectedType, setSelectedType] = useState(
    searchParams.get("type") || "All"
  );
  const [startDate, setStartDate] = useState(searchParams.get("start") || "");
  const [endDate, setEndDate] = useState(searchParams.get("end") || "");
  const [selectedBrand, setSelectedBrand] = useState("All");
  const [selectedFuel, setSelectedFuel] = useState(
    searchParams.get("fuel") || "All"
  );
  const [selectedTransmission, setSelectedTransmission] = useState("All");
  const [selectedSeats, setSelectedSeats] = useState(
    searchParams.get("seats") || "All"
  );
  const [maxPrice, setMaxPrice] = useState(5000);
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [sortBy, setSortBy] = useState<
    "recommended" | "price-asc" | "price-desc" | "rating-desc"
  >("recommended");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedLocation("All");
    setSelectedType("All");
    setStartDate("");
    setEndDate("");
    setSelectedBrand("All");
    setSelectedFuel("All");
    setSelectedTransmission("All");
    setSelectedSeats("All");
    setMaxPrice(5000);
    setOnlyAvailable(false);
    setSortBy("recommended");
  };

  const bookedCarIdsForRange = useMemo(() => {
    if (!startDate || !endDate) return new Set<string>();
    const conflicted = bookings
      .filter(
        (b) =>
          (b.status === "confirmed" || b.status === "pending") &&
          startDate <= b.end_date &&
          endDate >= b.start_date
      )
      .map((b) => b.car_id);
    return new Set(conflicted);
  }, [bookings, startDate, endDate]);

  const filteredCars = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = cars.filter((car) => {
      if (!car.approved) return false;
      if (onlyAvailable && (!car.available || bookedCarIdsForRange.has(car.id)))
        return false;
      if (car.price_per_day > maxPrice) return false;
      if (selectedLocation !== "All" && car.location !== selectedLocation)
        return false;
      if (selectedType !== "All" && car.car_type !== selectedType) return false;
      if (selectedBrand !== "All" && car.brand !== selectedBrand) return false;
      if (selectedFuel !== "All" && car.fuel !== selectedFuel) return false;
      if (
        selectedTransmission !== "All" &&
        car.transmission !== selectedTransmission
      )
        return false;
      if (selectedSeats !== "All" && String(car.seats) !== selectedSeats)
        return false;

      if (q) {
        const hay =
          `${car.name} ${car.brand} ${car.location} ${car.fuel} ${car.car_type}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "price-asc") return a.price_per_day - b.price_per_day;
      if (sortBy === "price-desc") return b.price_per_day - a.price_per_day;
      if (sortBy === "rating-desc") return b.rating - a.rating;
      return Number(b.available) - Number(a.available) || b.rating - a.rating;
    });
  }, [
    cars,
    searchQuery,
    selectedLocation,
    selectedType,
    selectedBrand,
    selectedFuel,
    selectedTransmission,
    selectedSeats,
    maxPrice,
    onlyAvailable,
    bookedCarIdsForRange,
    sortBy,
  ]);

  const filterSidebar = (
    <div className="space-y-6 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">
      <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
        <h2 className="flex items-center gap-2 text-sm font-bold text-white">
          <SlidersHorizontal className="h-4 w-4 text-orange-500" />
          Filters
        </h2>
        <button
          type="button"
          onClick={resetFilters}
          className="inline-flex items-center gap-1 text-xs font-medium text-orange-400 hover:text-orange-300"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>

      {/* Price Range */}
      <div>
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-zinc-300">Max Price / Day</span>
          <span className="font-bold text-orange-400">
            {formatINR(maxPrice)}
          </span>
        </div>
        <input
          type="range"
          min={1500}
          max={5000}
          step={150}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="mt-2.5 w-full cursor-pointer"
        />
        <div className="mt-1 flex justify-between text-[11px] text-zinc-500">
          <span>₹1,500</span>
          <span>₹5,000+</span>
        </div>
      </div>

      {/* Location */}
      <div>
        <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-zinc-300">
          <MapPin className="h-3.5 w-3.5 text-orange-500" />
          Gurugram Hub
        </label>
        <select
          value={selectedLocation}
          onChange={(e) => setSelectedLocation(e.target.value)}
          className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white outline-none focus:border-orange-500"
        >
          <option value="All">All Gurugram Hubs</option>
          {GURUGRAM_LOCATIONS.map((loc) => (
            <option key={loc} value={loc}>
              {loc}
            </option>
          ))}
        </select>
      </div>

      {/* Fuel */}
      <div>
        <span className="mb-2 block text-xs font-semibold text-zinc-300">
          Fuel Type
        </span>
        <div className="grid grid-cols-2 gap-2">
          {FUELS.map((fuel) => (
            <button
              key={fuel}
              type="button"
              onClick={() => setSelectedFuel(fuel)}
              className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                selectedFuel === fuel
                  ? "border-orange-500 bg-orange-500/15 text-orange-400"
                  : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700"
              }`}
            >
              {fuel}
            </button>
          ))}
        </div>
      </div>

      {/* Transmission */}
      <div>
        <span className="mb-2 block text-xs font-semibold text-zinc-300">
          Transmission
        </span>
        <div className="grid grid-cols-3 gap-2">
          {TRANSMISSIONS.map((tr) => (
            <button
              key={tr}
              type="button"
              onClick={() => setSelectedTransmission(tr)}
              className={`rounded-xl border px-2 py-2 text-xs font-semibold transition ${
                selectedTransmission === tr
                  ? "border-orange-500 bg-orange-500/15 text-orange-400"
                  : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700"
              }`}
            >
              {tr}
            </button>
          ))}
        </div>
      </div>

      {/* Seats */}
      <div>
        <span className="mb-2 block text-xs font-semibold text-zinc-300">
          Seats
        </span>
        <div className="grid grid-cols-4 gap-2">
          {SEATS_OPTIONS.map((seat) => (
            <button
              key={seat}
              type="button"
              onClick={() => setSelectedSeats(seat)}
              className={`rounded-xl border px-2 py-2 text-xs font-semibold transition ${
                selectedSeats === seat
                  ? "border-orange-500 bg-orange-500/15 text-orange-400"
                  : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700"
              }`}
            >
              {seat === "All" ? "All" : `${seat}S`}
            </button>
          ))}
        </div>
      </div>

      {/* Brand */}
      <div>
        <span className="mb-2 block text-xs font-semibold text-zinc-300">
          Brand
        </span>
        <div className="flex flex-wrap gap-2">
          {BRANDS.map((brand) => (
            <button
              key={brand}
              type="button"
              onClick={() => setSelectedBrand(brand)}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                selectedBrand === brand
                  ? "border-orange-500 bg-orange-500/15 text-orange-400"
                  : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700"
              }`}
            >
              {brand}
            </button>
          ))}
        </div>
      </div>

      {/* Available only toggle */}
      <label className="flex cursor-pointer items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-xs font-medium text-zinc-300">
        <span>Show Available Only</span>
        <input
          type="checkbox"
          checked={onlyAvailable}
          onChange={(e) => setOnlyAvailable(e.target.checked)}
          className="h-4 w-4 accent-orange-500"
        />
      </label>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header + Search + Sort */}
      <div className="flex flex-col gap-4 border-b border-zinc-800 pb-6 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
            Browse Rental Cars in Gurugram
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Showing {filteredCars.length} verified vehicles ready for pickup
          </p>
          {startDate && endDate && (
            <div className="mt-2 inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-3 py-1 text-xs font-medium text-orange-300">
              <Calendar className="h-3.5 w-3.5" />
              Trip Dates: {startDate} → {endDate}
              <button
                type="button"
                onClick={() => {
                  setStartDate("");
                  setEndDate("");
                }}
                className="ml-1 text-zinc-300 hover:text-white"
                aria-label="Clear dates"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:w-64 sm:flex-none">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-zinc-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Swift, Creta, Cyber Hub..."
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 py-2.5 pl-10 pr-4 text-sm text-white outline-none focus:border-orange-500"
            />
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2">
            <ArrowUpDown className="h-4 w-4 text-orange-400" />
            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as
                    | "recommended"
                    | "price-asc"
                    | "price-desc"
                    | "rating-desc"
                )
              }
              className="bg-transparent text-xs font-semibold text-white outline-none"
            >
              <option value="recommended" className="bg-zinc-950">
                Sort: Recommended
              </option>
              <option value="price-asc" className="bg-zinc-950">
                Price: Low to High
              </option>
              <option value="price-desc" className="bg-zinc-950">
                Price: High to Low
              </option>
              <option value="rating-desc" className="bg-zinc-950">
                Rating: Highest First
              </option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-xs font-semibold text-white lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4 text-orange-500" />
            Filters
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <aside className="hidden lg:col-span-3 lg:block">{filterSidebar}</aside>

        <div className="lg:col-span-9">
          {filteredCars.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="rounded-3xl border border-zinc-800 bg-zinc-900/50 p-12 text-center"
            >
              <p className="text-lg font-bold text-white">
                No cars match these filters
              </p>
              <p className="mt-1 text-sm text-zinc-400">
                Try increasing your max price or clearing a few filters.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 rounded-xl bg-orange-500 px-5 py-2.5 text-xs font-bold text-white hover:bg-orange-600"
              >
                Reset All Filters
              </button>
            </motion.div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {filteredCars.map((car, index) => (
                <CarCard
                  key={car.id}
                  car={car}
                  index={index}
                  startDate={startDate}
                  endDate={endDate}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm lg:hidden">
          <div className="h-full w-80 overflow-y-auto bg-zinc-950 p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-bold text-white">Filter Fleet</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="rounded-lg bg-zinc-900 p-2 text-zinc-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {filterSidebar}
          </div>
        </div>
      )}
    </div>
  );
}

export default function BrowseCarsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-zinc-400">
          Loading Gurugram fleet...
        </div>
      }
    >
      <BrowseCarsContent />
    </Suspense>
  );
}
