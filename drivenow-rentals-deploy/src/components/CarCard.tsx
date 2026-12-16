"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  Fuel,
  MapPin,
  Settings2,
  Star,
  Users,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import { Car } from "@/types";
import { formatINR } from "@/lib/pricing";

interface CarCardProps {
  car: Car;
  index?: number;
  startDate?: string;
  endDate?: string;
}

export default function CarCard({
  car,
  index = 0,
  startDate,
  endDate,
}: CarCardProps) {
  const query = new URLSearchParams();
  if (startDate) query.set("start", startDate);
  if (endDate) query.set("end", endDate);
  const queryString = query.toString();
  const detailHref = queryString ? `/cars/${car.id}?${queryString}` : `/cars/${car.id}`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.05, 0.35) }}
      whileHover={{ y: -4 }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-800/90 bg-zinc-900/70 shadow-lg transition hover:border-orange-500/50 hover:shadow-orange-500/10"
    >
      {/* Image */}
      <Link href={detailHref} className="relative block h-48 overflow-hidden bg-zinc-950">
        <Image
          src={car.image}
          alt={car.name}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/90 via-transparent to-zinc-950/30" />

        {/* Top badges */}
        <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md ${
              car.available
                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                : "bg-red-500/20 text-red-300 border border-red-500/40"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                car.available ? "bg-emerald-400" : "bg-red-400"
              }`}
            />
            {car.available ? "Available" : "Booked"}
          </span>

          <span className="inline-flex items-center gap-1 rounded-full border border-zinc-700/70 bg-zinc-950/80 px-2.5 py-1 text-xs font-semibold text-amber-400 backdrop-blur-md">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {car.rating.toFixed(1)}
          </span>
        </div>

        {/* Bottom brand tag */}
        <div className="absolute bottom-3 left-3 flex items-center gap-2">
          <span className="rounded-md bg-orange-500/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
            {car.brand}
          </span>
          {car.owner_verified && (
            <span className="inline-flex items-center gap-1 rounded-md bg-zinc-950/80 px-2 py-0.5 text-[10px] font-medium text-emerald-300 backdrop-blur">
              <ShieldCheck className="h-3 w-3" />
              Verified
            </span>
          )}
        </div>
      </Link>

      {/* Details */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <Link
              href={detailHref}
              className="text-base font-bold text-white transition group-hover:text-orange-400"
            >
              {car.name}
            </Link>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-zinc-400">
              <MapPin className="h-3.5 w-3.5 text-orange-500" />
              {car.location}
            </p>
          </div>
        </div>

        {/* Specs Pills */}
        <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-2.5 text-xs text-zinc-300">
          <div className="flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-orange-400" />
            <span>{car.seats} Seats</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Fuel className="h-3.5 w-3.5 text-orange-400" />
            <span>{car.fuel}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Settings2 className="h-3.5 w-3.5 text-orange-400" />
            <span>{car.transmission}</span>
          </div>
        </div>

        {/* Price + Action */}
        <div className="mt-auto flex items-center justify-between border-t border-zinc-800/80 pt-4 mt-4">
          <div>
            <span className="text-xl font-extrabold text-white">
              {formatINR(car.price_per_day)}
            </span>
            <span className="text-xs text-zinc-400"> / day</span>
          </div>

          <Link
            href={detailHref}
            className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-orange-600"
          >
            {car.available ? "View & Book" : "Details"}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </motion.div>
  );
}
