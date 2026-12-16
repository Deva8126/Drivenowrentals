-- DriveNow Rentals - Complete Supabase PostgreSQL Schema
-- Run this in your Supabase SQL Editor
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
-- 1. USERS TABLE
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'owner', 'admin')),
  phone TEXT,
  license TEXT,
  license_url TEXT,
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- 2. CARS TABLE
CREATE TABLE IF NOT EXISTS public.cars (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  brand TEXT NOT NULL,
  model_year INTEGER NOT NULL DEFAULT 2024,
  car_type TEXT NOT NULL DEFAULT 'SUV',
  price_per_day NUMERIC(10, 2) NOT NULL,
  image TEXT NOT NULL,
  images TEXT[] DEFAULT '{}',
  seats INTEGER NOT NULL DEFAULT 5,
  fuel TEXT NOT NULL CHECK (fuel IN ('Petrol', 'Diesel', 'EV')),
  transmission TEXT NOT NULL CHECK (transmission IN ('Auto', 'Manual')),
  mileage TEXT NOT NULL DEFAULT '18 km/l',
  ac BOOLEAN NOT NULL DEFAULT TRUE,
  features TEXT[] DEFAULT '{}',
  location TEXT NOT NULL,
  available BOOLEAN NOT NULL DEFAULT TRUE,
  approved BOOLEAN NOT NULL DEFAULT FALSE,
  rating NUMERIC(3, 2) NOT NULL DEFAULT 4.8,
  reviews_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- 3. BOOKINGS TABLE
CREATE TABLE IF NOT EXISTS public.bookings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  booking_code TEXT UNIQUE NOT NULL,
  car_id UUID NOT NULL REFERENCES public.cars(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  days INTEGER NOT NULL DEFAULT 1,
  base_amount NUMERIC(10, 2) NOT NULL,
  insurance_amount NUMERIC(10, 2) NOT NULL,
  tax_amount NUMERIC(10, 2) NOT NULL,
  total_price NUMERIC(10, 2) NOT NULL,
  driver_name TEXT NOT NULL,
  driver_phone TEXT NOT NULL,
  driver_email TEXT NOT NULL,
  license_number TEXT NOT NULL,
  license_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'rejected', 'completed', 'cancelled')),
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'refunded', 'failed')),
  payment_method TEXT DEFAULT 'razorpay',
  razorpay_order_id TEXT,
  razorpay_payment_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- 4. REVIEWS TABLE
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  car_id UUID NOT NULL REFERENCES public.cars(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_cars_owner_id ON public.cars(owner_id);
CREATE INDEX IF NOT EXISTS idx_cars_location ON public.cars(location);
CREATE INDEX IF NOT EXISTS idx_cars_brand ON public.cars(brand);
CREATE INDEX IF NOT EXISTS idx_bookings_car_id ON public.bookings(car_id);
CREATE INDEX IF NOT EXISTS idx_bookings_user_id ON public.bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_reviews_car_id ON public.reviews(car_id);
-- Helper function to check Admin role without RLS recursion
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;
-- Trigger: Automatically sync Supabase Auth OTP signups to public.users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users (id, name, email, role, phone, verified)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'role', 'customer'),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    COALESCE(NEW.raw_user_meta_data->>'role', 'customer') = 'admin'
  )
  ON CONFLICT (email) DO UPDATE
    SET name = EXCLUDED.name,
        phone = COALESCE(NULLIF(EXCLUDED.phone, ''), public.users.phone);
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();
-- Row Level Security (RLS)
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cars ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
-- Users policies
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON public.users;
CREATE POLICY "Public profiles are viewable by everyone" ON public.users
  FOR SELECT USING (true);
DROP POLICY IF EXISTS "Users can update own profile" ON public.users;
CREATE POLICY "Users can update own profile" ON public.users
  FOR UPDATE USING (auth.uid() = id OR public.is_admin());
DROP POLICY IF EXISTS "Users can insert own profile" ON public.users;
CREATE POLICY "Users can insert own profile" ON public.users
  FOR INSERT WITH CHECK (auth.uid() = id OR public.is_admin());
-- Cars policies
DROP POLICY IF EXISTS "Approved cars are viewable by everyone" ON public.cars;
CREATE POLICY "Approved cars are viewable by everyone" ON public.cars
  FOR SELECT USING (approved = true OR auth.uid() = owner_id OR public.is_admin());
DROP POLICY IF EXISTS "Owners can insert their own cars" ON public.cars;
CREATE POLICY "Owners can insert their own cars" ON public.cars
  FOR INSERT WITH CHECK (auth.uid() = owner_id OR public.is_admin());
DROP POLICY IF EXISTS "Owners can update their own cars" ON public.cars;
CREATE POLICY "Owners can update their own cars" ON public.cars
  FOR UPDATE USING (auth.uid() = owner_id OR public.is_admin());
DROP POLICY IF EXISTS "Owners can delete their own cars" ON public.cars;
CREATE POLICY "Owners can delete their own cars" ON public.cars
  FOR DELETE USING (auth.uid() = owner_id OR public.is_admin());
-- Bookings policies
DROP POLICY IF EXISTS "Users and car owners can view relevant bookings" ON public.bookings;
CREATE POLICY "Users and car owners can view relevant bookings" ON public.bookings
  FOR SELECT USING (
    auth.uid() = user_id OR
    public.is_admin() OR
    EXISTS (SELECT 1 FROM public.cars WHERE cars.id = bookings.car_id AND cars.owner_id = auth.uid())
  );
DROP POLICY IF EXISTS "Authenticated users can create bookings" ON public.bookings;
CREATE POLICY "Authenticated users can create bookings" ON public.bookings
  FOR INSERT WITH CHECK (auth.uid() = user_id OR public.is_admin());
DROP POLICY IF EXISTS "Owners and booking creators can update bookings" ON public.bookings;
CREATE POLICY "Owners and booking creators can update bookings" ON public.bookings
  FOR UPDATE USING (
    auth.uid() = user_id OR
    public.is_admin() OR
    EXISTS (SELECT 1 FROM public.cars WHERE cars.id = bookings.car_id AND cars.owner_id = auth.uid())
  );
-- Reviews policies
DROP POLICY IF EXISTS "Reviews are viewable by everyone" ON public.reviews;
CREATE POLICY "Reviews are viewable by everyone" ON public.reviews
  FOR SELECT USING (true);
DROP POLICY IF EXISTS "Authenticated users can create reviews" ON public.reviews;
CREATE POLICY "Authenticated users can create reviews" ON public.reviews
  FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users or admins can delete reviews" ON public.reviews;
CREATE POLICY "Users or admins can delete reviews" ON public.reviews
  FOR DELETE USING (auth.uid() = user_id OR public.is_admin());
-- Storage buckets for car images and driving licenses
INSERT INTO storage.buckets (id, name, public)
VALUES ('car-images', 'car-images', true)
ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public)
VALUES ('licenses', 'licenses', false)
ON CONFLICT (id) DO NOTHING;
-- Storage RLS Policies
DROP POLICY IF EXISTS "Car images are publicly accessible" ON storage.objects;
CREATE POLICY "Car images are publicly accessible" ON storage.objects
  FOR SELECT USING (bucket_id = 'car-images');
DROP POLICY IF EXISTS "Authenticated users can upload car images" ON storage.objects;
CREATE POLICY "Authenticated users can upload car images" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'car-images' AND auth.role() = 'authenticated');
DROP POLICY IF EXISTS "Authenticated users can update car images" ON storage.objects;
CREATE POLICY "Authenticated users can update car images" ON storage.objects
  FOR UPDATE USING (bucket_id = 'car-images' AND auth.uid() = owner);
DROP POLICY IF EXISTS "Authenticated users can upload licenses" ON storage.objects;
CREATE POLICY "Authenticated users can upload licenses" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'licenses' AND auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Users and admins can view licenses" ON storage.objects;
CREATE POLICY "Users and admins can view licenses" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'licenses' AND (auth.uid() = owner OR public.is_admin())
  );
-- Storage RLS Policies
DROP POLICY IF EXISTS "Car images are publicly accessible" ON storage.objects;
CREATE POLICY "Car images are publicly accessible" ON storage.objects
  FOR SELECT USING (bucket_id = 'car-images');

DROP POLICY IF EXISTS "Authenticated users can upload car images" ON storage.objects;
CREATE POLICY "Authenticated users can upload car images" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'car-images' AND auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Authenticated users can update car images" ON storage.objects;
CREATE POLICY "Authenticated users can update car images" ON storage.objects
  FOR UPDATE USING (bucket_id = 'car-images' AND auth.uid() = owner);

DROP POLICY IF EXISTS "Authenticated users can upload licenses" ON storage.objects;
CREATE POLICY "Authenticated users can upload licenses" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'licenses' AND auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Users and admins can view licenses" ON storage.objects;
CREATE POLICY "Users and admins can view licenses" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'licenses' AND (auth.uid() = owner OR public.is_admin())
  );



  