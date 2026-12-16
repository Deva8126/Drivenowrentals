"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Mail,
  KeyRound,
  User as UserIcon,
  Phone,
  ShieldCheck,
  CarFront,
  Briefcase,
  LayoutDashboard,
  CheckCircle2,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { useDriveNow } from "@/components/DriveNowProvider";
import { UserRole } from "@/types";

export default function AuthPage() {
  const router = useRouter();
  const {
    currentUser,
    isSupabaseLive,
    isMongoLive,
    loginWithOtp,
    verifyOtp,
    switchDemoRole,
  } = useDriveNow();

  const [mode, setMode] = useState<"login" | "signup">("login");
  const [role, setRole] = useState<UserRole>("customer");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"email" | "otp">("email");
  const [demoOtpHint, setDemoOtpHint] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await loginWithOtp(email, role, name, phone);
    setLoading(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    if (res.demoOtp) {
      setDemoOtpHint(res.demoOtp);
    }
    setStep("otp");
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await verifyOtp(email, otp, role, name, phone);
    setLoading(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    if (role === "owner") router.push("/owner");
    else if (role === "admin") router.push("/admin");
    else router.push("/cars");
  };

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-12 sm:px-6 lg:grid lg:grid-cols-12 lg:px-8">
      {/* Left Info Panel */}
      <motion.div
        initial={{ opacity: 0, x: -16 }}
        animate={{ opacity: 1, x: 0 }}
        className="flex flex-col justify-between rounded-3xl border border-zinc-800 bg-gradient-to-br from-zinc-900 via-zinc-950 to-zinc-950 p-8 lg:col-span-5"
      >
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-500/15 px-3 py-1 text-xs font-semibold text-orange-400">
            <Sparkles className="h-3.5 w-3.5" />
            Passwordless Email + OTP
          </span>
          <h1 className="mt-4 text-3xl font-extrabold text-white">
            Welcome to Drive<span className="text-orange-500">Now</span>
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-zinc-400">
            Sign in with a 6-digit OTP sent to your email. Choose your account
            role to book self-drive cars, manage your fleet, or administer the
            platform.
          </p>

          {/* Instant Demo Role Access */}
          <div className="mt-8 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Instant Demo Accounts
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Explore all dashboards right away with one click:
            </p>
            <div className="mt-3 grid gap-2">
              {[
                {
                  r: "customer" as UserRole,
                  label: "Customer • Aarav Sharma",
                  icon: CarFront,
                  dest: "/cars",
                },
                {
                  r: "owner" as UserRole,
                  label: "Owner • Rohan Verma",
                  icon: Briefcase,
                  dest: "/owner",
                },
                {
                  r: "admin" as UserRole,
                  label: "Admin • Devvansh Admin",
                  icon: LayoutDashboard,
                  dest: "/admin",
                },
              ].map((item) => (
                <button
                  key={item.r}
                  type="button"
                  onClick={() => {
                    switchDemoRole(item.r);
                    router.push(item.dest);
                  }}
                  className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-left text-xs font-semibold text-zinc-200 transition hover:border-orange-500/60 hover:text-orange-400"
                >
                  <span className="flex items-center gap-2">
                    <item.icon className="h-4 w-4 text-orange-500" />
                    {item.label}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center gap-2 text-xs text-zinc-400">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          {isMongoLive
            ? "Connected to MongoDB (Live Collections + OTP)"
            : isSupabaseLive
            ? "Connected to Supabase Auth (Live OTP)"
            : "Demo OTP Mode Active (set MONGODB_URI in .env.local for MongoDB)"}
        </div>
      </motion.div>

      {/* Right Auth Card */}
      <motion.div
        initial={{ opacity: 0, x: 16 }}
        animate={{ opacity: 1, x: 0 }}
        className="rounded-3xl border border-zinc-800 bg-zinc-900/80 p-6 sm:p-8 lg:col-span-7"
      >
        {currentUser && (
          <div className="mb-6 flex items-center justify-between rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              Signed in as <strong>{currentUser.name}</strong> ({currentUser.role})
            </span>
          </div>
        )}

        {/* Login / Signup toggle */}
        <div className="grid grid-cols-2 rounded-xl border border-zinc-800 bg-zinc-950 p-1">
          {(["login", "signup"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setMode(tab);
                setStep("email");
                setError(null);
              }}
              className={`rounded-lg py-2.5 text-sm font-semibold capitalize transition ${
                mode === tab
                  ? "bg-orange-500 text-white"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              {tab === "login" ? "Login with OTP" : "Create Account"}
            </button>
          ))}
        </div>

        {/* Role Selector */}
        <div className="mt-6">
          <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Select Role
          </label>
          <div className="mt-2 grid grid-cols-3 gap-2.5">
            {(["customer", "owner", "admin"] as UserRole[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r)}
                className={`rounded-xl border px-3 py-2.5 text-xs font-semibold capitalize transition ${
                  role === r
                    ? "border-orange-500 bg-orange-500/15 text-orange-400"
                    : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs font-medium text-red-300">
            {error}
          </div>
        )}

        {step === "email" ? (
          <form onSubmit={handleSendOtp} className="mt-6 space-y-4">
            {mode === "signup" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Full Name
                  </label>
                  <div className="relative">
                    <UserIcon className="absolute left-3.5 top-3 h-4 w-4 text-zinc-500" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Rohan Verma"
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pl-10 pr-4 text-sm text-white outline-none focus:border-orange-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Phone Number
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-3 h-4 w-4 text-zinc-500" />
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98100 12345"
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pl-10 pr-4 text-sm text-white outline-none focus:border-orange-500"
                    />
                  </div>
                </div>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-zinc-500" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pl-10 pr-4 text-sm text-white outline-none focus:border-orange-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 py-3 text-sm font-bold text-white shadow-lg shadow-orange-500/20 transition hover:bg-orange-600 disabled:opacity-60"
            >
              {loading ? "Sending OTP..." : "Send 6-Digit OTP"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
            {demoOtpHint && (
              <div className="flex items-center justify-between rounded-xl border border-orange-500/40 bg-orange-500/10 px-4 py-3 text-xs text-orange-300">
                <span>
                  Demo OTP for <strong>{email}</strong>:{" "}
                  <strong className="font-mono text-sm text-white">
                    {demoOtpHint}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => setOtp(demoOtpHint)}
                  className="rounded-lg bg-orange-500 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-orange-600"
                >
                  Auto-fill
                </button>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                Enter 6-Digit OTP sent to {email}
              </label>
              <div className="relative">
                <KeyRound className="absolute left-3.5 top-3 h-4 w-4 text-zinc-500" />
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="123456"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pl-10 pr-4 font-mono text-base tracking-[0.3em] text-white outline-none focus:border-orange-500"
                />
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setStep("email");
                  setOtp("");
                }}
                className="rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-xs font-semibold text-zinc-300 hover:border-zinc-500"
              >
                Change Email
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-orange-500 py-3 text-sm font-bold text-white shadow-lg shadow-orange-500/20 transition hover:bg-orange-600 disabled:opacity-60"
              >
                {loading ? "Verifying..." : "Verify & Continue"}
                <CheckCircle2 className="h-4 w-4" />
              </button>
            </div>
          </form>
        )}
      </motion.div>
    </div>
  );
}
