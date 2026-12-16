import Link from "next/link";
import { CarFront, MapPin, Phone, ShieldCheck, Mail } from "lucide-react";

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-zinc-800/80 bg-zinc-950 text-zinc-400">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
        <div className="space-y-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500 text-white">
              <CarFront className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold text-white">
              Drive<span className="text-orange-500">Now</span> Rentals
            </span>
          </Link>
          <p className="text-sm leading-relaxed text-zinc-400">
            Self-drive &amp; peer-to-peer car rentals across Gurugram and Delhi
            NCR. Verified owners, zero-liability insurance, and instant booking.
          </p>
          <div className="flex items-center gap-2 text-xs font-medium text-emerald-400">
            <ShieldCheck className="h-4 w-4" />
            100% Verified Fleet &amp; Razorpay Secured
          </div>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold text-white">Explore</h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/cars" className="hover:text-orange-400 transition">
                Browse All Cars
              </Link>
            </li>
            <li>
              <Link
                href="/cars?fuel=EV"
                className="hover:text-orange-400 transition"
              >
                Electric Vehicles (EV)
              </Link>
            </li>
            <li>
              <Link
                href="/cars?seats=7"
                className="hover:text-orange-400 transition"
              >
                7-Seater Family SUVs
              </Link>
            </li>
            <li>
              <Link href="/owner" className="hover:text-orange-400 transition">
                List Your Car &amp; Earn
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold text-white">
            Gurugram Pickup Hubs
          </h3>
          <ul className="space-y-2 text-sm">
            <li className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 text-orange-500" />
              Cyber Hub &amp; DLF Phase 3
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 text-orange-500" />
              Golf Course Road &amp; MG Road
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 text-orange-500" />
              Sohna Road &amp; Sector 29
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 text-orange-500" />
              Huda City Centre &amp; Udyog Vihar
            </li>
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold text-white">
            24/7 Support
          </h3>
          <ul className="space-y-2.5 text-sm">
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-orange-500" />
              +91 1800-202-4890
            </li>
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-orange-500" />
              support@drivenowrentals.in
            </li>
            <li className="pt-2">
              <Link
                href="/auth"
                className="inline-flex rounded-lg border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white hover:border-orange-500/50"
              >
                Partner / Customer Login
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-zinc-900 py-5 text-center text-xs text-zinc-500">
        © {new Date().getFullYear()} DriveNow Rentals Pvt. Ltd. • Gurugram, Haryana
      </div>
    </footer>
  );
}
