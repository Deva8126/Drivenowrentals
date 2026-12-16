"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  CarFront,
  Menu,
  X,
  User as UserIcon,
  ShieldCheck,
  LogOut,
  ChevronDown,
  LayoutDashboard,
  Briefcase,
  CalendarCheck,
} from "lucide-react";
import { useDriveNow } from "./DriveNowProvider";
import { UserRole } from "@/types";

export default function Navbar() {
  const pathname = usePathname();
  const { currentUser, switchDemoRole, logout } = useDriveNow();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);

  const navLinks = [
    { href: "/", label: "Home" },
    { href: "/cars", label: "Browse Cars" },
    { href: "/bookings", label: "My Trips" },
    { href: "/owner", label: "Owner Hub" },
    { href: "/admin", label: "Admin" },
  ];

  const handleRoleSwitch = (role: UserRole) => {
    switchDemoRole(role);
    setRoleMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 shadow-lg shadow-orange-500/25 transition-transform group-hover:scale-105">
            <CarFront className="h-5 w-5 text-white" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-white">
              Drive<span className="text-orange-500">Now</span>
            </span>
            <p className="text-[10px] font-medium uppercase tracking-widest text-zinc-400">
              Rentals • Gurugram
            </p>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/"
                : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`relative rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "text-orange-400"
                    : "text-zinc-300 hover:bg-zinc-900 hover:text-white"
                }`}
              >
                {link.label}
                {active && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-x-2 -bottom-[15px] h-0.5 rounded-full bg-orange-500"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* User / Role / Auth Controls */}
        <div className="hidden items-center gap-3 md:flex">
          {currentUser ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setRoleMenuOpen((v) => !v)}
                className="flex items-center gap-2.5 rounded-xl border border-zinc-800 bg-zinc-900/80 px-3 py-1.5 text-left transition hover:border-orange-500/50"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-500/15 text-orange-400">
                  <UserIcon className="h-4 w-4" />
                </div>
                <div className="leading-tight">
                  <div className="flex items-center gap-1 text-xs font-semibold text-white">
                    {currentUser.name}
                    {currentUser.verified && (
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                    )}
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-orange-400">
                    {currentUser.role}
                  </span>
                </div>
                <ChevronDown className="h-4 w-4 text-zinc-400" />
              </button>

              <AnimatePresence>
                {roleMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.96 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 mt-2 w-60 rounded-2xl border border-zinc-800 bg-zinc-900 p-2 shadow-2xl"
                  >
                    <div className="border-b border-zinc-800 px-3 py-2">
                      <p className="text-xs font-medium text-zinc-400">
                        Switch Demo Role
                      </p>
                      <div className="mt-2 grid grid-cols-3 gap-1">
                        {(["customer", "owner", "admin"] as UserRole[]).map(
                          (role) => (
                            <button
                              key={role}
                              type="button"
                              onClick={() => handleRoleSwitch(role)}
                              className={`rounded-lg px-2 py-1.5 text-[11px] font-semibold capitalize transition ${
                                currentUser.role === role
                                  ? "bg-orange-500 text-white"
                                  : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                              }`}
                            >
                              {role}
                            </button>
                          )
                        )}
                      </div>
                    </div>

                    <div className="mt-1 space-y-0.5">
                      <Link
                        href="/bookings"
                        onClick={() => setRoleMenuOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
                      >
                        <CalendarCheck className="h-4 w-4 text-orange-400" />
                        My Bookings
                      </Link>
                      <Link
                        href="/owner"
                        onClick={() => setRoleMenuOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
                      >
                        <Briefcase className="h-4 w-4 text-orange-400" />
                        Owner Dashboard
                      </Link>
                      <Link
                        href="/admin"
                        onClick={() => setRoleMenuOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
                      >
                        <LayoutDashboard className="h-4 w-4 text-orange-400" />
                        Admin Panel
                      </Link>
                      <Link
                        href="/auth"
                        onClick={() => setRoleMenuOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
                      >
                        <UserIcon className="h-4 w-4 text-zinc-400" />
                        OTP Login / Switch Account
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          logout();
                          setRoleMenuOpen(false);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-red-400 hover:bg-red-500/10"
                      >
                        <LogOut className="h-4 w-4" />
                        Sign Out
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <Link
              href="/auth"
              className="rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-orange-500/20 transition hover:bg-orange-600"
            >
              Login / Sign Up
            </Link>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="rounded-lg border border-zinc-800 bg-zinc-900 p-2 text-zinc-300 md:hidden"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-zinc-800 bg-zinc-950 md:hidden"
          >
            <div className="space-y-2 px-4 py-4">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={`block rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                    pathname === link.href
                      ? "bg-orange-500/15 text-orange-400"
                      : "text-zinc-300 hover:bg-zinc-900"
                  }`}
                >
                  {link.label}
                </Link>
              ))}

              <div className="border-t border-zinc-800 pt-3">
                <p className="mb-2 text-xs font-medium text-zinc-400">
                  Quick Role Switch
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(["customer", "owner", "admin"] as UserRole[]).map((role) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => {
                        handleRoleSwitch(role);
                        setMobileOpen(false);
                      }}
                      className={`rounded-lg py-2 text-xs font-semibold capitalize ${
                        currentUser?.role === role
                          ? "bg-orange-500 text-white"
                          : "bg-zinc-900 text-zinc-300"
                      }`}
                    >
                      {role}
                    </button>
                  ))}
                </div>

                <Link
                  href="/auth"
                  onClick={() => setMobileOpen(false)}
                  className="mt-3 block w-full rounded-xl bg-orange-500 py-2.5 text-center text-sm font-semibold text-white"
                >
                  {currentUser ? "OTP Login / Switch Account" : "Login / Sign Up"}
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
