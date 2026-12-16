# DriveNow Rentals — Gurugram Car Rental Portal

A complete self-drive and peer-to-peer car rental platform built with **Next.js (App Router)**, **Tailwind CSS**, **Framer Motion**, **Supabase (Auth + PostgreSQL)**, and **Razorpay** payments.

## Features Built

1. **Home Page (`/`)**
   - Hero search bar (Gurugram Hub Location, Pickup Date, Return Date, Car Type)
   - Animated Popular Cars horizontal carousel
   - Why Choose Us (Comprehensive Insurance, 24/7 Support, Verified Cars)
   - How It Works 3-step guide & Owner Hub CTA

2. **Browse Cars (`/cars`)**
   - Filters for Price Range, Fuel (`Petrol` / `Diesel` / `EV`), Transmission (`Auto` / `Manual`), Seats (`4` / `5` / `7`), Brand (`Maruti`, `Hyundai`, `Mahindra`, `Tata`, `Kia`, `Toyota`), and Gurugram Hub
   - Live search + sorting by Recommended, Price (Low/High), and Rating
   - Pre-seeded with **12 Gurugram fleet cars** (Swift, Baleno, Creta, Innova Crysta, Thar, Nexon EV, Seltos, XUV700, Harrier, i20 N Line, Ertiga, Carens)

3. **Car Detail Page (`/cars/[id]`)**
   - Multi-image gallery with thumbnail switcher
   - Specifications (`Mileage`, `Fuel`, `Transmission`, `Seats`, `AC`) & included features
   - Owner card with Verified badge
   - Interactive date picker with overlap detection & full price breakdown (`Per Day + Insurance + 18% GST = Total`)
   - Customer reviews list + live review submission form

4. **Booking Flow (`/book/[id]`)**
   - 5-step checkout: Dates -> Driver Details -> Driving License Upload (with preview) -> Razorpay Payment (`/api/payments/create-order` + `/api/payments/verify`) -> Confirmed Booking ID (`DN-XXXXXX`)

5. **Owner Dashboard (`/owner`)**
   - Add / Edit / Delete cars with multi-photo upload, Gurugram hubs, and features
   - Animated 6-month earnings bar chart
   - Accept / Reject incoming booking requests

6. **Admin Dashboard (`/admin`)**
   - Approve / Unapprove car listings
   - Verify customer & owner KYC status
   - Manage all bookings
   - Razorpay payment reports with CSV export

7. **Auth (`/auth`)**
   - Passwordless Email + 6-digit OTP flow (live Supabase Auth when configured, or instant Demo OTP & one-click role switcher for `Customer`, `Owner`, `Admin`)

## Setup & Deployment

1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. **Connect MongoDB (Recommended):**
   - Set `MONGODB_URI` (MongoDB Atlas `mongodb+srv://...` or local `mongodb://127.0.0.1:27017/drivenow_rentals`) and `MONGODB_DB=drivenow_rentals` in `.env.local`.
   - On first API request, `src/lib/mongodb.ts` automatically creates indexes and seeds the `users`, `cars`, `bookings`, and `reviews` collections with the 12 Gurugram vehicles.
   - Verify connectivity at `GET /api/health/db`.
3. **Optional Supabase Mode:** If `MONGODB_URI` is not set, you can alternatively configure Supabase keys and run `supabase/schema.sql` + `supabase/seed.sql` in your Supabase SQL Editor. Without either database configured, Demo Mode uses localStorage automatically.
4. Install dependencies and start the development server:
   ```bash
   npm install
   npm run dev
   ```
5. Deploy directly to Vercel with the environment variables from `.env.example`.
