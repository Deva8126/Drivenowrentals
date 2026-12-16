"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import {
  LayoutDashboard,
  CarFront,
  Users,
  CalendarCheck,
  IndianRupee,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  Download,
  RotateCcw,
  Eye,
  X,
  Search,
} from "lucide-react";
import { useDriveNow } from "@/components/DriveNowProvider";
import { formatINR } from "@/lib/pricing";

type AdminTab = "cars" | "users" | "bookings" | "reports";

export default function AdminDashboardPage() {
  const {
    cars,
    users,
    bookings,
    currentUser,
    switchDemoRole,
    approveCar,
    updateCar,
    verifyUser,
    updateBookingStatus,
    resetDemoData,
  } = useDriveNow();

  const [activeTab, setActiveTab] = useState<AdminTab>("cars");
  const [searchTerm, setSearchTerm] = useState("");
  const [licenseModal, setLicenseModal] = useState<{
    name: string;
    licenseNumber: string;
    licenseUrl?: string;
  } | null>(null);

  const pendingCarsCount = cars.filter((c) => !c.approved).length;
  const unverifiedUsersCount = users.filter((u) => !u.verified).length;

  const paymentSummary = useMemo(() => {
    const paid = bookings.filter((b) => b.payment_status === "paid");
    const gross = paid.reduce((s, b) => s + b.total_price, 0);
    const insurance = paid.reduce((s, b) => s + b.insurance_amount, 0);
    const gst = paid.reduce((s, b) => s + b.tax_amount, 0);
    const platformCommission = Math.round(
      paid.reduce((s, b) => s + b.base_amount * 0.15, 0)
    );
    return { count: paid.length, gross, insurance, gst, platformCommission };
  }, [bookings]);

  const query = searchTerm.trim().toLowerCase();

  const filteredCars = useMemo(() => {
    return [...cars]
      .filter((c) =>
        query
          ? `${c.name} ${c.location} ${c.owner_name || ""}`
              .toLowerCase()
              .includes(query)
          : true
      )
      .sort((a, b) => Number(a.approved) - Number(b.approved));
  }, [cars, query]);

  const filteredUsers = useMemo(() => {
    return users.filter((u) =>
      query
        ? `${u.name} ${u.email} ${u.role} ${u.license || ""}`
            .toLowerCase()
            .includes(query)
        : true
    );
  }, [users, query]);

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) =>
      query
        ? `${b.booking_code} ${b.car_name || ""} ${b.driver_name} ${b.status}`
            .toLowerCase()
            .includes(query)
        : true
    );
  }, [bookings, query]);

  const exportPaymentCsv = () => {
    const header =
      "BookingCode,Car,Customer,StartDate,EndDate,BaseINR,InsuranceINR,GST_INR,TotalINR,Status,PaymentStatus,Gateway,TransactionID\n";
    const rows = bookings
      .map(
        (b) =>
          `${b.booking_code},"${b.car_name || ""}","${b.driver_name}",${b.start_date},${b.end_date},${b.base_amount},${b.insurance_amount},${b.tax_amount},${b.total_price},${b.status},${b.payment_status},${b.payment_method},${b.razorpay_payment_id || ""}`
      )
      .join("\n");
    const blob = new Blob([header + rows], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `drivenow-payment-report-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {currentUser?.role !== "admin" && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-500/40 bg-orange-500/10 px-4 py-3 text-xs text-orange-200">
          <span>
            Viewing Admin Console in preview mode (current role:{" "}
            <strong className="capitalize">
              {currentUser?.role || "guest"}
            </strong>
            ).
          </span>
          <button
            type="button"
            onClick={() => switchDemoRole("admin")}
            className="rounded-lg bg-orange-500 px-3 py-1.5 font-bold text-white hover:bg-orange-600"
          >
            Switch to Admin Role
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-orange-500">
            <LayoutDashboard className="h-3.5 w-3.5" />
            DriveNow Operations Control
          </span>
          <h1 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
            Admin Dashboard
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search cars, users, bookings..."
              className="rounded-xl border border-zinc-800 bg-zinc-900 py-2 pl-9 pr-3 text-xs text-white outline-none focus:border-orange-500"
            />
          </div>

          <button
            type="button"
            onClick={resetDemoData}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2 text-xs font-semibold text-zinc-300 hover:border-orange-500"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Demo Data
          </button>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/75 p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-400">
            <span>Fleet Approvals</span>
            <CarFront className="h-4 w-4 text-orange-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-white">
            {cars.length} Cars
          </p>
          <p className="mt-1 text-xs text-amber-400">
            {pendingCarsCount} awaiting approval
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/75 p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-400">
            <span>User Verification</span>
            <Users className="h-4 w-4 text-orange-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-white">
            {users.length} Users
          </p>
          <p className="mt-1 text-xs text-amber-400">
            {unverifiedUsersCount} pending KYC
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/75 p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-400">
            <span>Total Bookings</span>
            <CalendarCheck className="h-4 w-4 text-orange-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-white">
            {bookings.length} Trips
          </p>
          <p className="mt-1 text-xs text-emerald-400">
            {bookings.filter((b) => b.status === "confirmed").length} active
            confirmed
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/75 p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-400">
            <span>Gross Payment Volume</span>
            <IndianRupee className="h-4 w-4 text-orange-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-white">
            {formatINR(paymentSummary.gross)}
          </p>
          <p className="mt-1 text-xs text-emerald-400">
            {paymentSummary.count} settled transactions
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-8 flex flex-wrap gap-2 border-b border-zinc-800 pb-3">
        {[
          { id: "cars", label: `Approve Cars (${filteredCars.length})` },
          { id: "users", label: `Verify Users (${filteredUsers.length})` },
          { id: "bookings", label: `Manage Bookings (${filteredBookings.length})` },
          { id: "reports", label: "Payment Reports" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as AdminTab)}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === tab.id
                ? "bg-orange-500 text-white"
                : "bg-zinc-900 text-zinc-400 hover:text-white"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: APPROVE CARS */}
      {activeTab === "cars" && (
        <div className="mt-6 space-y-3">
          {filteredCars.map((car) => (
            <div
              key={car.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/75 p-4 sm:flex-row sm:items-center"
            >
              <div className="flex items-center gap-4">
                <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-zinc-950">
                  <Image
                    src={car.image}
                    alt={car.name}
                    fill
                    className="object-cover"
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-white">{car.name}</h3>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        car.approved
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-amber-500/20 text-amber-300"
                      }`}
                    >
                      {car.approved ? "Approved" : "Pending Approval"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    Owner: {car.owner_name || car.owner_id} • {car.location} •{" "}
                    {formatINR(car.price_per_day)}/day
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    updateCar(car.id, { available: !car.available })
                  }
                  className="rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-semibold text-zinc-300"
                >
                  {car.available ? "Set Booked" : "Set Available"}
                </button>
                {car.approved ? (
                  <button
                    type="button"
                    onClick={() => approveCar(car.id, false)}
                    className="inline-flex items-center gap-1 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-300"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Unapprove
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => approveCar(car.id, true)}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-zinc-950 hover:bg-emerald-400"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve Car
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: VERIFY USERS */}
      {activeTab === "users" && (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-zinc-800 bg-zinc-900/60">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-800 bg-zinc-950 text-zinc-400">
              <tr>
                <th className="px-4 py-3.5 font-semibold">User</th>
                <th className="px-4 py-3.5 font-semibold">Role</th>
                <th className="px-4 py-3.5 font-semibold">Phone</th>
                <th className="px-4 py-3.5 font-semibold">License / KYC</th>
                <th className="px-4 py-3.5 font-semibold">Verification</th>
                <th className="px-4 py-3.5 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {filteredUsers.map((u) => (
                <tr key={u.id} className="hover:bg-zinc-950/50">
                  <td className="px-4 py-3.5">
                    <p className="font-bold text-white">{u.name}</p>
                    <p className="text-[11px] text-zinc-400">{u.email}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="rounded-md bg-zinc-800 px-2 py-0.5 font-semibold uppercase text-orange-400">
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-zinc-300">{u.phone}</td>
                  <td className="px-4 py-3.5 font-mono text-zinc-300">
                    <div className="flex items-center gap-2">
                      <span>{u.license || "—"}</span>
                      {(u.license || u.license_url) && (
                        <button
                          type="button"
                          onClick={() =>
                            setLicenseModal({
                              name: u.name,
                              licenseNumber: u.license || "Not provided",
                              licenseUrl: u.license_url,
                            })
                          }
                          className="rounded-md border border-zinc-700 bg-zinc-950 p-1 text-orange-400 hover:border-orange-500"
                          title="Inspect KYC License"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    {u.verified ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-semibold text-emerald-300">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Verified
                      </span>
                    ) : (
                      <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 font-semibold text-amber-300">
                        Unverified
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => verifyUser(u.id, !u.verified)}
                      className={`rounded-lg px-3 py-1.5 font-bold ${
                        u.verified
                          ? "border border-zinc-700 bg-zinc-950 text-zinc-300"
                          : "bg-emerald-500 text-zinc-950 hover:bg-emerald-400"
                      }`}
                    >
                      {u.verified ? "Revoke" : "Verify KYC"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: MANAGE BOOKINGS */}
      {activeTab === "bookings" && (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-zinc-800 bg-zinc-900/60">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-800 bg-zinc-950 text-zinc-400">
              <tr>
                <th className="px-4 py-3.5 font-semibold">Code</th>
                <th className="px-4 py-3.5 font-semibold">Vehicle</th>
                <th className="px-4 py-3.5 font-semibold">Driver &amp; License</th>
                <th className="px-4 py-3.5 font-semibold">Dates</th>
                <th className="px-4 py-3.5 font-semibold">Total</th>
                <th className="px-4 py-3.5 font-semibold">Status</th>
                <th className="px-4 py-3.5 font-semibold">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {filteredBookings.map((bk) => (
                <tr key={bk.id} className="hover:bg-zinc-950/50">
                  <td className="px-4 py-3.5 font-mono font-bold text-orange-400">
                    {bk.booking_code}
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-white">
                    {bk.car_name}
                  </td>
                  <td className="px-4 py-3.5 text-zinc-300">
                    <div className="flex items-center gap-2">
                      <div>
                        <p className="font-semibold text-white">
                          {bk.driver_name}
                        </p>
                        <p className="font-mono text-[11px] text-zinc-500">
                          {bk.license_number}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setLicenseModal({
                            name: bk.driver_name,
                            licenseNumber: bk.license_number,
                            licenseUrl: bk.license_url,
                          })
                        }
                        className="rounded-md border border-zinc-700 bg-zinc-950 p-1 text-orange-400 hover:border-orange-500"
                        title="View Driving License"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-zinc-300">
                    {bk.start_date} → {bk.end_date}
                  </td>
                  <td className="px-4 py-3.5 font-bold text-white">
                    {formatINR(bk.total_price)}
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="rounded-full bg-zinc-800 px-2.5 py-0.5 font-semibold capitalize text-zinc-200">
                      {bk.status}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <select
                      value={bk.status}
                      onChange={(e) =>
                        updateBookingStatus(
                          bk.id,
                          e.target.value as
                            | "pending"
                            | "confirmed"
                            | "completed"
                            | "rejected"
                            | "cancelled"
                        )
                      }
                      className="rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-white"
                    >
                      <option value="pending">Pending</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="completed">Completed</option>
                      <option value="rejected">Rejected</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 4: PAYMENT REPORTS */}
      {activeTab === "reports" && (
        <div className="mt-6 space-y-6">
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
              <p className="text-xs text-zinc-400">Total Collected</p>
              <p className="mt-1 text-xl font-extrabold text-white">
                {formatINR(paymentSummary.gross)}
              </p>
            </div>
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
              <p className="text-xs text-zinc-400">Insurance Pool</p>
              <p className="mt-1 text-xl font-extrabold text-emerald-400">
                {formatINR(paymentSummary.insurance)}
              </p>
            </div>
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
              <p className="text-xs text-zinc-400">GST Collected (18%)</p>
              <p className="mt-1 text-xl font-extrabold text-zinc-200">
                {formatINR(paymentSummary.gst)}
              </p>
            </div>
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
              <p className="text-xs text-zinc-400">Platform Fee (15%)</p>
              <p className="mt-1 text-xl font-extrabold text-orange-400">
                {formatINR(paymentSummary.platformCommission)}
              </p>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={exportPaymentCsv}
              className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-xs font-bold text-white hover:bg-orange-600"
            >
              <Download className="h-4 w-4" />
              Export Payment CSV Report
            </button>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-zinc-800 bg-zinc-900/60">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-zinc-800 bg-zinc-950 text-zinc-400">
                <tr>
                  <th className="px-4 py-3.5 font-semibold">Booking Code</th>
                  <th className="px-4 py-3.5 font-semibold">Gateway</th>
                  <th className="px-4 py-3.5 font-semibold">Transaction ID</th>
                  <th className="px-4 py-3.5 font-semibold">Base Fare</th>
                  <th className="px-4 py-3.5 font-semibold">Insurance</th>
                  <th className="px-4 py-3.5 font-semibold">GST</th>
                  <th className="px-4 py-3.5 font-semibold">Total</th>
                  <th className="px-4 py-3.5 font-semibold">Payment Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {bookings.map((bk) => (
                  <tr key={bk.id} className="hover:bg-zinc-950/50">
                    <td className="px-4 py-3.5 font-mono font-bold text-orange-400">
                      {bk.booking_code}
                    </td>
                    <td className="px-4 py-3.5 uppercase text-zinc-300">
                      {bk.payment_method}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-zinc-300">
                      {bk.razorpay_payment_id || "—"}
                    </td>
                    <td className="px-4 py-3.5 text-zinc-200">
                      {formatINR(bk.base_amount)}
                    </td>
                    <td className="px-4 py-3.5 text-zinc-300">
                      {formatINR(bk.insurance_amount)}
                    </td>
                    <td className="px-4 py-3.5 text-zinc-300">
                      {formatINR(bk.tax_amount)}
                    </td>
                    <td className="px-4 py-3.5 font-bold text-white">
                      {formatINR(bk.total_price)}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-semibold uppercase ${
                          bk.payment_status === "paid"
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-amber-500/15 text-amber-300"
                        }`}
                      >
                        {bk.payment_status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* KYC License Preview Modal */}
      {licenseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-zinc-800 bg-zinc-900 p-6">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-white">
                  KYC Driving License • {licenseModal.name}
                </h3>
                <p className="font-mono text-xs text-orange-400">
                  {licenseModal.licenseNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLicenseModal(null)}
                className="rounded-lg bg-zinc-800 p-1.5 text-zinc-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 rounded-2xl border border-zinc-800 bg-zinc-950 p-4 text-center">
              {licenseModal.licenseUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={licenseModal.licenseUrl}
                  alt="Uploaded Driving License"
                  className="mx-auto max-h-60 rounded-xl object-contain"
                />
              ) : (
                <div className="py-10 text-xs text-zinc-400">
                  <ShieldCheck className="mx-auto mb-2 h-8 w-8 text-emerald-400" />
                  <p className="font-semibold text-zinc-200">
                    License Number On File
                  </p>
                  <p className="mt-1 font-mono text-orange-400">
                    {licenseModal.licenseNumber}
                  </p>
                  <p className="mt-1 text-zinc-500">
                    (No photo attached in seed demo data; new uploads display
                    here)
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
