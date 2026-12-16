import type { Metadata } from "next";
import "./globals.css";
import { DriveNowProvider } from "@/components/DriveNowProvider";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "DriveNow Rentals | Self-Drive & Peer-to-Peer Car Rentals in Gurugram",
  description:
    "Rent verified SUVs, hatchbacks, MPVs, and EVs across Gurugram or list your car to earn monthly passive income. Powered by Next.js, Supabase, and Razorpay.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased dark">
      <body className="min-h-full flex flex-col bg-zinc-950 text-zinc-100 selection:bg-orange-500 selection:text-white">
        <DriveNowProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </DriveNowProvider>
      </body>
    </html>
  );
}
