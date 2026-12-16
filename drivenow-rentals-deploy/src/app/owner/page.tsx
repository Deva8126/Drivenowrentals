"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  PlusCircle,
  CarFront,
  IndianRupee,
  CalendarCheck,
  TrendingUp,
  Edit3,
  Trash2,
  Check,
  X,
  Upload,
  MapPin,
  Briefcase,
  ShieldCheck,
} from "lucide-react";
import { useDriveNow } from "@/components/DriveNowProvider";
import { uploadFileToStorage } from "@/lib/supabase/storage";
import { GURUGRAM_LOCATIONS, OWNER_EARNINGS_DATA } from "@/data/mockData";
import { formatINR } from "@/lib/pricing";
import { Car, CarType, FuelType, TransmissionType } from "@/types";

const FEATURE_OPTIONS = [
  "Apple CarPlay",
  "Panoramic Sunroof",
  "Reverse Camera",
  "FASTag Enabled",
  "Cruise Control",
  "Ventilated Seats",
  "Wireless Charger",
  "4x4 Low Ratio",
];

const DEFAULT_CAR_PHOTO =
  "https://images.unsplash.com/photo-1575090536203-2a6193126514?auto=format&fit=crop&w=1200&q=80";

export default function OwnerDashboardPage() {
  const {
    cars,
    bookings,
    currentUser,
    switchDemoRole,
    addCar,
    updateCar,
    deleteCar,
    updateBookingStatus,
  } = useDriveNow();

  const [activeTab, setActiveTab] = useState<"overview" | "cars" | "bookings">(
    "overview"
  );
  const [formOpen, setFormOpen] = useState(false);
  const [editingCar, setEditingCar] = useState<Car | null>(null);

  // Car form state
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("Hyundai");
  const [modelYear, setModelYear] = useState(2025);
  const [carType, setCarType] = useState<CarType>("SUV");
  const [pricePerDay, setPricePerDay] = useState(2800);
  const [location, setLocation] = useState<string>(GURUGRAM_LOCATIONS[0]);
  const [fuel, setFuel] = useState<FuelType>("Petrol");
  const [transmission, setTransmission] = useState<TransmissionType>("Auto");
  const [seats, setSeats] = useState(5);
  const [mileage, setMileage] = useState("18.5 km/l");
  const [features, setFeatures] = useState<string[]>([
    "Apple CarPlay",
    "FASTag Enabled",
  ]);
  const [photoUrls, setPhotoUrls] = useState<string[]>([DEFAULT_CAR_PHOTO]);
  const [customPhotoInput, setCustomPhotoInput] = useState("");

  const ownerId =
    currentUser?.role === "owner" ? currentUser.id : "u-owner-1";

  const myCars = useMemo(() => {
    if (currentUser?.role === "admin") return cars;
    return cars.filter((c) => c.owner_id === ownerId);
  }, [cars, currentUser, ownerId]);

  const myCarIds = useMemo(() => new Set(myCars.map((c) => c.id)), [myCars]);

  const myBookings = useMemo(() => {
    return bookings.filter(
      (b) => myCarIds.has(b.car_id) || b.owner_id === ownerId
    );
  }, [bookings, myCarIds, ownerId]);

  const pendingRequests = myBookings.filter((b) => b.status === "pending");
  const confirmedEarnings = myBookings
    .filter((b) => b.status === "confirmed" || b.status === "completed")
    .reduce((sum, b) => sum + b.base_amount, 0);

  const openAddModal = () => {
    setEditingCar(null);
    setName("");
    setBrand("Hyundai");
    setModelYear(2025);
    setCarType("SUV");
    setPricePerDay(2800);
    setLocation(GURUGRAM_LOCATIONS[0]);
    setFuel("Petrol");
    setTransmission("Auto");
    setSeats(5);
    setMileage("18.5 km/l");
    setFeatures(["Apple CarPlay", "FASTag Enabled"]);
    setPhotoUrls([DEFAULT_CAR_PHOTO]);
    setFormOpen(true);
  };

  const openEditModal = (car: Car) => {
    setEditingCar(car);
    setName(car.name);
    setBrand(car.brand);
    setModelYear(car.model_year);
    setCarType(car.car_type);
    setPricePerDay(car.price_per_day);
    setLocation(car.location);
    setFuel(car.fuel);
    setTransmission(car.transmission);
    setSeats(car.seats);
    setMileage(car.mileage);
    setFeatures(car.features || []);
    setPhotoUrls(car.images?.length ? car.images : [car.image]);
    setFormOpen(true);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    for (const file of Array.from(files)) {
      const { url } = await uploadFileToStorage("car-images", file, ownerId);
      setPhotoUrls((prev) => [
        url,
        ...prev.filter((u) => u !== DEFAULT_CAR_PHOTO),
      ]);
    }
  };

  const toggleFeature = (feat: string) => {
    setFeatures((prev) =>
      prev.includes(feat) ? prev.filter((f) => f !== feat) : [...prev, feat]
    );
  };

  const handleSaveCar = async (e: React.FormEvent) => {
    e.preventDefault();
    const primaryImage = photoUrls[0] || DEFAULT_CAR_PHOTO;

    if (editingCar) {
      await updateCar(editingCar.id, {
        name,
        brand,
        model_year: Number(modelYear),
        car_type: carType,
        price_per_day: Number(pricePerDay),
        location,
        fuel,
        transmission,
        seats: Number(seats),
        mileage,
        features,
        image: primaryImage,
        images: photoUrls,
      });
    } else {
      await addCar({
        owner_id: ownerId,
        owner_name: currentUser?.name || "Rohan Verma",
        owner_phone: currentUser?.phone || "+91 98104 77621",
        owner_verified: currentUser?.verified ?? true,
        name,
        brand,
        model_year: Number(modelYear),
        car_type: carType,
        price_per_day: Number(pricePerDay),
        image: primaryImage,
        images: photoUrls,
        seats: Number(seats),
        fuel,
        transmission,
        mileage,
        ac: true,
        features,
        location,
        available: true,
      });
    }

    setFormOpen(false);
  };

  const liveChartData = useMemo(() => {
    return OWNER_EARNINGS_DATA.map((item, idx) =>
      idx === OWNER_EARNINGS_DATA.length - 1
        ? { ...item, earnings: item.earnings + confirmedEarnings }
        : item
    );
  }, [confirmedEarnings]);

  const maxChartEarning = Math.max(
    ...liveChartData.map((d) => d.earnings),
    1
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Role Notice if currently customer */}
      {currentUser?.role === "customer" && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-500/40 bg-orange-500/10 px-4 py-3 text-xs text-orange-200">
          <span>
            You are viewing Owner Hub in preview mode while signed in as{" "}
            <strong>Customer</strong>. Switch to Owner account to manage your
            own fleet.
          </span>
          <button
            type="button"
            onClick={() => switchDemoRole("owner")}
            className="rounded-lg bg-orange-500 px-3 py-1.5 font-bold text-white hover:bg-orange-600"
          >
            Switch to Owner Role
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-orange-500">
            <Briefcase className="h-3.5 w-3.5" />
            Owner Partner Portal
          </span>
          <h1 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
            Manage Your Fleet &amp; Earnings
          </h1>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-orange-500/20 hover:from-orange-600 hover:to-orange-700"
        >
          <PlusCircle className="h-4 w-4" />
          Add New Car
        </button>
      </div>

      {/* KPI Cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "Listed Cars",
            value: String(myCars.length),
            sub: `${myCars.filter((c) => c.available).length} available now`,
            icon: CarFront,
          },
          {
            label: "Booking Requests",
            value: String(pendingRequests.length),
            sub: "Awaiting your response",
            icon: CalendarCheck,
          },
          {
            label: "Confirmed Trip Revenue",
            value: formatINR(confirmedEarnings),
            sub: "Live active bookings",
            icon: IndianRupee,
          },
          {
            label: "6-Month Payouts",
            value: formatINR(
              OWNER_EARNINGS_DATA.reduce((a, b) => a + b.earnings, 0) +
                confirmedEarnings
            ),
            sub: "+24% vs last quarter",
            icon: TrendingUp,
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-zinc-800 bg-zinc-900/75 p-5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-400">
                {kpi.label}
              </span>
              <kpi.icon className="h-4 w-4 text-orange-500" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-white">
              {kpi.value}
            </p>
            <p className="mt-1 text-xs text-zinc-500">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {/* Navigation Tabs */}
      <div className="mt-8 flex gap-2 border-b border-zinc-800 pb-3">
        {[
          { id: "overview", label: "Earnings & Requests" },
          { id: "cars", label: `My Cars (${myCars.length})` },
          { id: "bookings", label: `All Bookings (${myBookings.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() =>
              setActiveTab(t.id as "overview" | "cars" | "bookings")
            }
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === t.id
                ? "bg-orange-500 text-white"
                : "bg-zinc-900 text-zinc-400 hover:text-white"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB: OVERVIEW (EARNINGS CHART + PENDING REQUESTS) */}
      {activeTab === "overview" && (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          {/* Animated Earnings Chart */}
          <div className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-6 lg:col-span-7">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-white">
                  Monthly Rental Earnings
                </h2>
                <p className="text-xs text-zinc-400">
                  Net owner payouts (INR) across Gurugram trips
                </p>
              </div>
              <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
                +24.4% Growth
              </span>
            </div>

            <div className="mt-8 flex h-60 items-end justify-between gap-3 border-b border-zinc-800 pb-3">
              {liveChartData.map((bar, idx) => {
                const heightPct = Math.round(
                  (bar.earnings / maxChartEarning) * 100
                );
                return (
                  <div
                    key={bar.month}
                    className="group flex flex-1 flex-col items-center justify-end gap-2 h-full"
                  >
                    <span className="text-[11px] font-bold text-zinc-300 opacity-80 group-hover:text-orange-400">
                      ₹{(bar.earnings / 1000).toFixed(1)}k
                    </span>
                    <div className="relative flex w-full max-w-[46px] flex-1 items-end rounded-t-xl bg-zinc-950/80 p-1">
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${heightPct}%` }}
                        transition={{ duration: 0.6, delay: idx * 0.08 }}
                        className="w-full rounded-lg bg-gradient-to-t from-orange-600 to-amber-400 shadow-lg shadow-orange-500/20"
                      />
                    </div>
                    <span className="text-xs font-semibold text-zinc-400">
                      {bar.month}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Pending Booking Requests */}
          <div className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-6 lg:col-span-5">
            <h2 className="text-base font-bold text-white">
              Pending Booking Requests ({pendingRequests.length})
            </h2>
            <div className="mt-4 space-y-3">
              {pendingRequests.length === 0 ? (
                <p className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 text-center text-xs text-zinc-400">
                  All booking requests have been processed.
                </p>
              ) : (
                pendingRequests.map((bk) => (
                  <div
                    key={bk.id}
                    className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-[11px] font-bold text-orange-400">
                          {bk.booking_code}
                        </span>
                        <h3 className="text-sm font-bold text-white">
                          {bk.car_name}
                        </h3>
                        <p className="mt-0.5 text-xs text-zinc-400">
                          {bk.driver_name} • {bk.start_date} → {bk.end_date}
                        </p>
                      </div>
                      <span className="text-sm font-extrabold text-white">
                        {formatINR(bk.base_amount)}
                      </span>
                    </div>

                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => updateBookingStatus(bk.id, "confirmed")}
                        className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-500 py-2 text-xs font-bold text-zinc-950 hover:bg-emerald-400"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => updateBookingStatus(bk.id, "rejected")}
                        className="flex flex-1 items-center justify-center gap-1 rounded-xl border border-red-500/40 bg-red-500/10 py-2 text-xs font-bold text-red-300 hover:bg-red-500/20"
                      >
                        <X className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB: MY CARS */}
      {activeTab === "cars" && (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {myCars.map((car) => (
            <div
              key={car.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/75"
            >
              <div className="relative h-44 bg-zinc-950">
                <Image
                  src={car.image}
                  alt={car.name}
                  fill
                  className="object-cover"
                />
                <div className="absolute left-3 top-3 flex gap-1.5">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      car.approved
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                        : "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                    }`}
                  >
                    {car.approved ? "Approved" : "Pending Admin"}
                  </span>
                </div>
              </div>

              <div className="flex flex-1 flex-col p-4">
                <h3 className="text-base font-bold text-white">{car.name}</h3>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-zinc-400">
                  <MapPin className="h-3.5 w-3.5 text-orange-500" />
                  {car.location}
                </p>

                <div className="mt-3 flex items-center justify-between text-xs">
                  <span className="font-extrabold text-orange-400 text-base">
                    {formatINR(car.price_per_day)}/day
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateCar(car.id, { available: !car.available })
                    }
                    className={`rounded-lg px-2.5 py-1 font-semibold ${
                      car.available
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-zinc-800 text-zinc-400"
                    }`}
                  >
                    {car.available ? "Active" : "Paused"}
                  </button>
                </div>

                <div className="mt-4 flex gap-2 border-t border-zinc-800 pt-3">
                  <button
                    type="button"
                    onClick={() => openEditModal(car)}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-950 py-2 text-xs font-semibold text-zinc-200 hover:border-orange-500"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCar(car.id)}
                    className="flex items-center justify-center gap-1 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB: ALL OWNER BOOKINGS */}
      {activeTab === "bookings" && (
        <div className="mt-8 overflow-x-auto rounded-2xl border border-zinc-800 bg-zinc-900/60">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-800 bg-zinc-950 text-zinc-400">
              <tr>
                <th className="px-4 py-3.5 font-semibold">Booking ID</th>
                <th className="px-4 py-3.5 font-semibold">Car</th>
                <th className="px-4 py-3.5 font-semibold">Customer</th>
                <th className="px-4 py-3.5 font-semibold">Dates</th>
                <th className="px-4 py-3.5 font-semibold">Amount</th>
                <th className="px-4 py-3.5 font-semibold">Status</th>
                <th className="px-4 py-3.5 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {myBookings.map((bk) => (
                <tr key={bk.id} className="hover:bg-zinc-950/50">
                  <td className="px-4 py-3.5 font-mono font-bold text-orange-400">
                    {bk.booking_code}
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-white">
                    {bk.car_name}
                  </td>
                  <td className="px-4 py-3.5 text-zinc-300">
                    {bk.driver_name}
                    <p className="text-[11px] text-zinc-500">
                      {bk.license_number}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 text-zinc-300">
                    {bk.start_date} → {bk.end_date}
                  </td>
                  <td className="px-4 py-3.5 font-bold text-white">
                    {formatINR(bk.base_amount)}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-semibold capitalize ${
                        bk.status === "confirmed" || bk.status === "completed"
                          ? "bg-emerald-500/15 text-emerald-300"
                          : bk.status === "pending"
                          ? "bg-amber-500/15 text-amber-300"
                          : "bg-red-500/15 text-red-300"
                      }`}
                    >
                      {bk.status}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    {bk.status === "pending" ? (
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateBookingStatus(bk.id, "confirmed")}
                          className="rounded-lg bg-emerald-500 px-2.5 py-1 font-bold text-zinc-950"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => updateBookingStatus(bk.id, "rejected")}
                          className="rounded-lg bg-red-500/20 px-2.5 py-1 font-bold text-red-300"
                        >
                          Reject
                        </button>
                      </div>
                    ) : (
                      <span className="text-zinc-500">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ADD / EDIT CAR MODAL */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-zinc-800 bg-zinc-900 p-6 sm:p-8"
          >
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
              <h2 className="text-lg font-extrabold text-white">
                {editingCar ? "Edit Car Listing" : "Add New Car to DriveNow"}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg bg-zinc-800 p-1.5 text-zinc-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCar} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-300">
                    Car Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Hyundai Verna SX(O)"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-300">
                    Brand
                  </label>
                  <select
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-500"
                  >
                    {["Maruti", "Hyundai", "Mahindra", "Tata", "Kia", "Toyota"].map(
                      (b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-300">
                    Model Year
                  </label>
                  <input
                    type="number"
                    min={2018}
                    max={2027}
                    value={modelYear}
                    onChange={(e) => setModelYear(Number(e.target.value))}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-300">
                    Price / Day (₹)
                  </label>
                  <input
                    type="number"
                    min={800}
                    step={50}
                    required
                    value={pricePerDay}
                    onChange={(e) => setPricePerDay(Number(e.target.value))}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-300">
                    Car Type
                  </label>
                  <select
                    value={carType}
                    onChange={(e) => setCarType(e.target.value as CarType)}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-500"
                  >
                    {["Hatchback", "SUV", "MPV", "EV", "Sedan"].map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-300">
                    Fuel
                  </label>
                  <select
                    value={fuel}
                    onChange={(e) => setFuel(e.target.value as FuelType)}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white"
                  >
                    <option value="Petrol">Petrol</option>
                    <option value="Diesel">Diesel</option>
                    <option value="EV">EV</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-300">
                    Transmission
                  </label>
                  <select
                    value={transmission}
                    onChange={(e) =>
                      setTransmission(e.target.value as TransmissionType)
                    }
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white"
                  >
                    <option value="Auto">Auto</option>
                    <option value="Manual">Manual</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-300">
                    Seats
                  </label>
                  <select
                    value={seats}
                    onChange={(e) => setSeats(Number(e.target.value))}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white"
                  >
                    <option value={4}>4 Seats</option>
                    <option value={5}>5 Seats</option>
                    <option value={7}>7 Seats</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-300">
                    Mileage
                  </label>
                  <input
                    type="text"
                    value={mileage}
                    onChange={(e) => setMileage(e.target.value)}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-300">
                  Gurugram Pickup Hub
                </label>
                <select
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white"
                >
                  {GURUGRAM_LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>

              {/* Photo Upload + URL */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                  Car Photos
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-zinc-700 bg-zinc-950 px-4 py-2 text-xs font-semibold text-orange-400 hover:border-orange-500">
                    <Upload className="h-3.5 w-3.5" />
                    Upload Photo(s)
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>

                  <input
                    type="url"
                    value={customPhotoInput}
                    onChange={(e) => setCustomPhotoInput(e.target.value)}
                    placeholder="Or paste Unsplash image URL..."
                    className="flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (customPhotoInput.trim()) {
                        setPhotoUrls((prev) => [
                          customPhotoInput.trim(),
                          ...prev,
                        ]);
                        setCustomPhotoInput("");
                      }
                    }}
                    className="rounded-xl bg-zinc-800 px-3 py-2 text-xs font-semibold text-white"
                  >
                    Add URL
                  </button>
                </div>

                <div className="mt-2 flex gap-2 overflow-x-auto">
                  {photoUrls.map((url, idx) => (
                    <div
                      key={`${url.slice(0, 24)}-${idx}`}
                      className="relative h-16 w-24 shrink-0 overflow-hidden rounded-xl border border-zinc-700"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={url}
                        alt="Car preview"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Features */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                  Features
                </label>
                <div className="flex flex-wrap gap-2">
                  {FEATURE_OPTIONS.map((feat) => (
                    <button
                      key={feat}
                      type="button"
                      onClick={() => toggleFeature(feat)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                        features.includes(feat)
                          ? "border-orange-500 bg-orange-500/15 text-orange-400"
                          : "border-zinc-800 bg-zinc-950 text-zinc-400"
                      }`}
                    >
                      {feat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-zinc-800 pt-4">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-xl border border-zinc-700 px-5 py-2.5 text-xs font-semibold text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-6 py-2.5 text-xs font-bold text-white hover:bg-orange-600"
                >
                  <ShieldCheck className="h-4 w-4" />
                  {editingCar ? "Save Changes" : "Publish Car"}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
