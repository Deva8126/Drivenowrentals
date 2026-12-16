"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import {
  Booking,
  BookingStatus,
  Car,
  Review,
  User,
  UserRole,
} from "@/types";
import {
  INITIAL_BOOKINGS,
  INITIAL_CARS,
  INITIAL_REVIEWS,
  INITIAL_USERS,
} from "@/data/mockData";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

interface DriveNowContextValue {
  cars: Car[];
  users: User[];
  bookings: Booking[];
  reviews: Review[];
  currentUser: User | null;
  isHydrated: boolean;
  isSupabaseLive: boolean;
  isMongoLive: boolean;
  dbMode: "mongodb" | "supabase" | "demo";
  // Auth actions
  loginWithOtp: (
    email: string,
    role?: UserRole,
    name?: string,
    phone?: string
  ) => Promise<{ demoOtp?: string; error?: string }>;
  verifyOtp: (
    email: string,
    otp: string,
    role?: UserRole,
    name?: string,
    phone?: string
  ) => Promise<{ error?: string }>;
  switchDemoRole: (role: UserRole) => void;
  updateProfile: (
    updates: Partial<Pick<User, "name" | "phone" | "license" | "license_url">>
  ) => Promise<void>;
  logout: () => Promise<void>;
  // Car actions
  addCar: (
    car: Omit<Car, "id" | "created_at" | "rating" | "reviews_count" | "approved">
  ) => Promise<Car>;
  updateCar: (id: string, updates: Partial<Car>) => Promise<void>;
  deleteCar: (id: string) => Promise<void>;
  approveCar: (id: string, approved: boolean) => Promise<void>;
  // Booking actions
  createBooking: (
    booking: Omit<Booking, "id" | "created_at">
  ) => Promise<Booking>;
  updateBookingStatus: (id: string, status: BookingStatus) => Promise<void>;
  // User actions
  verifyUser: (id: string, verified: boolean) => Promise<void>;
  // Review actions
  addReview: (review: Omit<Review, "id" | "created_at">) => Promise<void>;
  // Reset demo data
  resetDemoData: () => void;
}

const STORAGE_KEYS = {
  CARS: "drivenow_cars_v1",
  USERS: "drivenow_users_v1",
  BOOKINGS: "drivenow_bookings_v1",
  REVIEWS: "drivenow_reviews_v1",
  CURRENT_USER: "drivenow_current_user_v1",
  PENDING_OTP: "drivenow_pending_otp_v1",
};

const DriveNowContext = createContext<DriveNowContextValue | null>(null);

export function DriveNowProvider({ children }: { children: React.ReactNode }) {
  const [cars, setCars] = useState<Car[]>(INITIAL_CARS);
  const [users, setUsers] = useState<User[]>(INITIAL_USERS);
  const [bookings, setBookings] = useState<Booking[]>(INITIAL_BOOKINGS);
  const [reviews, setReviews] = useState<Review[]>(INITIAL_REVIEWS);
  const [currentUser, setCurrentUser] = useState<User | null>(INITIAL_USERS[0]);
  const [isHydrated, setIsHydrated] = useState(false);
  const isSupabaseLive = isSupabaseConfigured();
  const [dbMode, setDbMode] = useState<"mongodb" | "supabase" | "demo">(
    isSupabaseLive ? "supabase" : "demo"
  );
  const isMongoLive = dbMode === "mongodb";

  // Hydrate from localStorage, MongoDB (/api/bootstrap), or Supabase DB
  useEffect(() => {
    const hydrateLocal = () => {
      try {
        const savedCars = localStorage.getItem(STORAGE_KEYS.CARS);
        const savedUsers = localStorage.getItem(STORAGE_KEYS.USERS);
        const savedBookings = localStorage.getItem(STORAGE_KEYS.BOOKINGS);
        const savedReviews = localStorage.getItem(STORAGE_KEYS.REVIEWS);
        const savedUser = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);

        if (savedCars) setCars(JSON.parse(savedCars));
        if (savedUsers) setUsers(JSON.parse(savedUsers));
        if (savedBookings) setBookings(JSON.parse(savedBookings));
        if (savedReviews) setReviews(JSON.parse(savedReviews));
        if (savedUser) setCurrentUser(JSON.parse(savedUser));
      } catch {
        // Fallback to initial seed data
      } finally {
        setIsHydrated(true);
      }
    };

    queueMicrotask(hydrateLocal);

    (async () => {
      try {
        const bootRes = await fetch("/api/bootstrap", { cache: "no-store" });
        if (bootRes.ok) {
          const bootData = await bootRes.json();
          if (bootData.mode === "mongodb") {
            setDbMode("mongodb");
            if (Array.isArray(bootData.users) && bootData.users.length > 0) {
              setUsers(bootData.users);
              setCurrentUser((prev) => {
                if (!prev) return prev;
                const matched = (bootData.users as User[]).find(
                  (u) =>
                    u.id === prev.id ||
                    u.email.toLowerCase() === prev.email.toLowerCase()
                );
                return matched || prev;
              });
            }
            if (Array.isArray(bootData.cars) && bootData.cars.length > 0) {
              setCars(bootData.cars);
            }
            if (Array.isArray(bootData.bookings)) {
              setBookings(bootData.bookings);
            }
            if (Array.isArray(bootData.reviews)) {
              setReviews(bootData.reviews);
            }
            return;
          }
        }
      } catch {
        // Ignore and fall back to Supabase or localStorage
      }

      if (isSupabaseLive) {
      const supabase = createClient();
      if (supabase) {
        (async () => {
          try {
            const [usersRes, carsRes, reviewsRes, bookingsRes, authRes] =
              await Promise.all([
                supabase.from("users").select("*").order("created_at", { ascending: false }),
                supabase.from("cars").select("*").order("created_at", { ascending: false }),
                supabase.from("reviews").select("*").order("created_at", { ascending: false }),
                supabase.from("bookings").select("*").order("created_at", { ascending: false }),
                supabase.auth.getUser(),
              ]);

            const liveUsers = (usersRes.data as User[]) || [];
            if (liveUsers.length > 0) {
              setUsers(liveUsers);
            }

            if (carsRes.data && carsRes.data.length > 0) {
              const userMap = new Map(liveUsers.map((u) => [u.id, u]));
              const enrichedCars: Car[] = (carsRes.data as Car[]).map((c) => {
                const owner = userMap.get(c.owner_id);
                return {
                  ...c,
                  price_per_day: Number(c.price_per_day),
                  rating: Number(c.rating),
                  owner_name: owner?.name || c.owner_name || "DriveNow Partner",
                  owner_phone: owner?.phone || c.owner_phone || "+91 98104 77621",
                  owner_verified: owner?.verified ?? c.owner_verified ?? true,
                };
              });
              setCars(enrichedCars);

              if (bookingsRes.data && bookingsRes.data.length > 0) {
                const carMap = new Map(enrichedCars.map((c) => [c.id, c]));
                const enrichedBookings: Booking[] = (bookingsRes.data as Booking[]).map(
                  (b) => {
                    const car = carMap.get(b.car_id);
                    return {
                      ...b,
                      base_amount: Number(b.base_amount),
                      insurance_amount: Number(b.insurance_amount),
                      tax_amount: Number(b.tax_amount),
                      total_price: Number(b.total_price),
                      car_name: car?.name || b.car_name,
                      car_image: car?.image || b.car_image,
                      car_location: car?.location || b.car_location,
                      owner_id: car?.owner_id || b.owner_id,
                    };
                  }
                );
                setBookings(enrichedBookings);
              }
            }

            if (reviewsRes.data && reviewsRes.data.length > 0) {
              setReviews(reviewsRes.data as Review[]);
            }

            if (authRes.data.user?.email) {
              const matched = liveUsers.find(
                (u) => u.email.toLowerCase() === authRes.data.user!.email!.toLowerCase()
              );
              if (matched) setCurrentUser(matched);
            }
          } catch {
            // Keep seed data if Supabase tables are not initialized yet
          }
        })();
      }
      }
    })();
  }, [isSupabaseLive]);

  // Persist changes to localStorage
  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.CARS, JSON.stringify(cars));
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
      localStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify(bookings));
      localStorage.setItem(STORAGE_KEYS.REVIEWS, JSON.stringify(reviews));
      if (currentUser) {
        localStorage.setItem(
          STORAGE_KEYS.CURRENT_USER,
          JSON.stringify(currentUser)
        );
      } else {
        localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [cars, users, bookings, reviews, currentUser, isHydrated]);

  const loginWithOtp = useCallback(
    async (
      email: string,
      role: UserRole = "customer",
      name?: string,
      phone?: string
    ) => {
      const normalizedEmail = email.trim().toLowerCase();
      if (!normalizedEmail || !normalizedEmail.includes("@")) {
        return { error: "Please enter a valid email address." };
      }

      if (isMongoLive) {
        const res = await fetch("/api/auth/otp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: normalizedEmail }),
        });
        const data = await res.json();
        if (!res.ok) return { error: data.error || "Unable to generate OTP." };
        return { demoOtp: data.demoOtp };
      }

      if (isSupabaseLive) {
        const supabase = createClient();
        if (supabase) {
          const { error } = await supabase.auth.signInWithOtp({
            email: normalizedEmail,
            options: {
              data: { name: name || normalizedEmail.split("@")[0], role, phone },
            },
          });
          if (error) return { error: error.message };
          return {};
        }
      }

      const demoOtp = String(Math.floor(100000 + Math.random() * 900000));
      sessionStorage.setItem(
        STORAGE_KEYS.PENDING_OTP,
        JSON.stringify({ email: normalizedEmail, otp: demoOtp })
      );
      return { demoOtp };
    },
    [isMongoLive, isSupabaseLive]
  );

  const verifyOtp = useCallback(
    async (
      email: string,
      otp: string,
      role: UserRole = "customer",
      name?: string,
      phone?: string
    ) => {
      const normalizedEmail = email.trim().toLowerCase();

      if (isMongoLive) {
        const res = await fetch("/api/auth/otp", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: normalizedEmail,
            otp,
            role,
            name,
            phone,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          return { error: data.error || "Invalid OTP code." };
        }
        const savedUser = data.user as User;
        setCurrentUser(savedUser);
        setUsers((prev) => [
          savedUser,
          ...prev.filter((u) => u.id !== savedUser.id && u.email !== savedUser.email),
        ]);
        return {};
      }

      if (isSupabaseLive) {
        const supabase = createClient();
        if (supabase) {
          const { data, error } = await supabase.auth.verifyOtp({
            email: normalizedEmail,
            token: otp.trim(),
            type: "email",
          });
          if (error) return { error: error.message };

          if (data.user) {
            const { data: existingProfile } = await supabase
              .from("users")
              .select("*")
              .eq("email", normalizedEmail)
              .single();

            if (existingProfile) {
              setCurrentUser(existingProfile as User);
            } else {
              const newProfile: User = {
                id: data.user.id,
                name: name?.trim() || normalizedEmail.split("@")[0],
                email: normalizedEmail,
                role,
                phone: phone?.trim() || "+91 98100 00000",
                verified: role === "admin",
                created_at: new Date().toISOString(),
              };
              await supabase.from("users").upsert(newProfile);
              setCurrentUser(newProfile);
              setUsers((prev) => [
                newProfile,
                ...prev.filter((u) => u.email !== normalizedEmail),
              ]);
            }
          }
          return {};
        }
      }

      const raw = sessionStorage.getItem(STORAGE_KEYS.PENDING_OTP);
      const pending = raw ? JSON.parse(raw) : null;
      if (
        !pending ||
        pending.email !== normalizedEmail ||
        pending.otp !== otp.trim()
      ) {
        return {
          error: "Invalid OTP code. Please check the 6-digit code and try again.",
        };
      }

      sessionStorage.removeItem(STORAGE_KEYS.PENDING_OTP);
      const existing = users.find(
        (u) => u.email.toLowerCase() === normalizedEmail
      );
      if (existing) {
        const updatedUser: User = {
          ...existing,
          role: role || existing.role,
          name: name?.trim() || existing.name,
          phone: phone?.trim() || existing.phone,
        };
        setUsers((prev) =>
          prev.map((u) => (u.id === existing.id ? updatedUser : u))
        );
        setCurrentUser(updatedUser);
      } else {
        const createdUser: User = {
          id: `u-${Date.now()}`,
          name: name?.trim() || normalizedEmail.split("@")[0],
          email: normalizedEmail,
          role,
          phone: phone?.trim() || "+91 98110 22334",
          verified: role === "admin",
          created_at: new Date().toISOString(),
        };
        setUsers((prev) => [createdUser, ...prev]);
        setCurrentUser(createdUser);
      }

      return {};
    },
    [isMongoLive, isSupabaseLive, users]
  );

  const switchDemoRole = useCallback(
    (role: UserRole) => {
      const matched = users.find((u) => u.role === role);
      if (matched) {
        setCurrentUser(matched);
      }
    },
    [users]
  );

  const updateProfile = useCallback(
    async (
      updates: Partial<Pick<User, "name" | "phone" | "license" | "license_url">>
    ) => {
      if (!currentUser) return;
      const nextUser: User = { ...currentUser, ...updates };
      setCurrentUser(nextUser);
      setUsers((prev) =>
        prev.map((u) => (u.id === currentUser.id ? nextUser : u))
      );

      if (isMongoLive) {
        await fetch(`/api/users/${currentUser.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updates),
        });
        return;
      }

      if (isSupabaseLive) {
        const supabase = createClient();
        if (supabase) {
          await supabase.from("users").update(updates).eq("id", currentUser.id);
        }
      }
    },
    [currentUser, isMongoLive, isSupabaseLive]
  );

  const logout = useCallback(async () => {
    if (isSupabaseLive) {
      const supabase = createClient();
      if (supabase) await supabase.auth.signOut();
    }
    setCurrentUser(null);
  }, [isSupabaseLive]);

  const addCar = useCallback(
    async (
      carData: Omit<
        Car,
        "id" | "created_at" | "rating" | "reviews_count" | "approved"
      >
    ): Promise<Car> => {
      const approved =
        currentUser?.role === "admin" || Boolean(currentUser?.verified);

      if (isMongoLive) {
        const res = await fetch("/api/cars", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...carData, approved }),
        });
        if (res.ok) {
          const data = await res.json();
          const insertedCar = data.car as Car;
          setCars((prev) => [insertedCar, ...prev]);
          return insertedCar;
        }
      }

      if (isSupabaseLive) {
        const supabase = createClient();
        if (supabase) {
          const { data, error } = await supabase
            .from("cars")
            .insert({
              owner_id: carData.owner_id,
              name: carData.name,
              brand: carData.brand,
              model_year: carData.model_year,
              car_type: carData.car_type,
              price_per_day: carData.price_per_day,
              image: carData.image,
              images: carData.images,
              seats: carData.seats,
              fuel: carData.fuel,
              transmission: carData.transmission,
              mileage: carData.mileage,
              ac: carData.ac,
              features: carData.features,
              location: carData.location,
              available: carData.available,
              approved,
            })
            .select()
            .single();

          if (!error && data) {
            const insertedCar: Car = {
              ...(data as Car),
              price_per_day: Number(data.price_per_day),
              rating: Number(data.rating),
              owner_name: carData.owner_name,
              owner_phone: carData.owner_phone,
              owner_verified: carData.owner_verified,
            };
            setCars((prev) => [insertedCar, ...prev]);
            return insertedCar;
          }
        }
      }

      const newCar: Car = {
        ...carData,
        id: `car-${Date.now()}`,
        approved,
        rating: 5.0,
        reviews_count: 0,
        created_at: new Date().toISOString(),
      };
      setCars((prev) => [newCar, ...prev]);
      return newCar;
    },
    [currentUser, isMongoLive, isSupabaseLive]
  );

  const updateCar = useCallback(
    async (id: string, updates: Partial<Car>) => {
      setCars((prev) =>
        prev.map((car) => (car.id === id ? { ...car, ...updates } : car))
      );

      if (isMongoLive) {
        await fetch(`/api/cars/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updates),
        });
        return;
      }

      if (isSupabaseLive) {
        const supabase = createClient();
        if (supabase) {
          const dbUpdates = { ...updates };
          delete dbUpdates.owner_name;
          delete dbUpdates.owner_phone;
          delete dbUpdates.owner_verified;
          await supabase.from("cars").update(dbUpdates).eq("id", id);
        }
      }
    },
    [isMongoLive, isSupabaseLive]
  );

  const deleteCar = useCallback(
    async (id: string) => {
      setCars((prev) => prev.filter((car) => car.id !== id));
      if (isMongoLive) {
        await fetch(`/api/cars/${id}`, { method: "DELETE" });
        return;
      }
      if (isSupabaseLive) {
        const supabase = createClient();
        if (supabase) {
          await supabase.from("cars").delete().eq("id", id);
        }
      }
    },
    [isMongoLive, isSupabaseLive]
  );

  const approveCar = useCallback(
    async (id: string, approved: boolean) => {
      setCars((prev) =>
        prev.map((car) => (car.id === id ? { ...car, approved } : car))
      );
      if (isMongoLive) {
        await fetch(`/api/cars/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ approved }),
        });
        return;
      }
      if (isSupabaseLive) {
        const supabase = createClient();
        if (supabase) {
          await supabase.from("cars").update({ approved }).eq("id", id);
        }
      }
    },
    [isMongoLive, isSupabaseLive]
  );

  const createBooking = useCallback(
    async (bookingData: Omit<Booking, "id" | "created_at">): Promise<Booking> => {
      if (isMongoLive) {
        const res = await fetch("/api/bookings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(bookingData),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Unable to save booking in MongoDB.");
        }
        const inserted = data.booking as Booking;
        setBookings((prev) => [inserted, ...prev]);
        return inserted;
      }

      if (isSupabaseLive) {
        const supabase = createClient();
        if (supabase) {
          const { data, error } = await supabase
            .from("bookings")
            .insert({
              booking_code: bookingData.booking_code,
              car_id: bookingData.car_id,
              user_id: bookingData.user_id,
              start_date: bookingData.start_date,
              end_date: bookingData.end_date,
              days: bookingData.days,
              base_amount: bookingData.base_amount,
              insurance_amount: bookingData.insurance_amount,
              tax_amount: bookingData.tax_amount,
              total_price: bookingData.total_price,
              driver_name: bookingData.driver_name,
              driver_phone: bookingData.driver_phone,
              driver_email: bookingData.driver_email,
              license_number: bookingData.license_number,
              license_url: bookingData.license_url,
              status: bookingData.status,
              payment_status: bookingData.payment_status,
              payment_method: bookingData.payment_method,
              razorpay_order_id: bookingData.razorpay_order_id,
              razorpay_payment_id: bookingData.razorpay_payment_id,
            })
            .select()
            .single();

          if (!error && data) {
            const inserted: Booking = {
              ...(data as Booking),
              car_name: bookingData.car_name,
              car_image: bookingData.car_image,
              car_location: bookingData.car_location,
              owner_id: bookingData.owner_id,
            };
            setBookings((prev) => [inserted, ...prev]);
            return inserted;
          }
        }
      }

      const newBooking: Booking = {
        ...bookingData,
        id: `bk-${Date.now()}`,
        created_at: new Date().toISOString(),
      };
      setBookings((prev) => [newBooking, ...prev]);
      return newBooking;
    },
    [isMongoLive, isSupabaseLive]
  );

  const updateBookingStatus = useCallback(
    async (id: string, status: BookingStatus) => {
      const nextPaymentStatus =
        status === "rejected" || status === "cancelled" ? "refunded" : undefined;

      setBookings((prev) =>
        prev.map((bk) =>
          bk.id === id
            ? {
                ...bk,
                status,
                payment_status: nextPaymentStatus || bk.payment_status,
              }
            : bk
        )
      );

      if (isMongoLive) {
        await fetch(`/api/bookings/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        });
        return;
      }

      if (isSupabaseLive) {
        const supabase = createClient();
        if (supabase) {
          await supabase
            .from("bookings")
            .update(
              nextPaymentStatus
                ? { status, payment_status: nextPaymentStatus }
                : { status }
            )
            .eq("id", id);
        }
      }
    },
    [isMongoLive, isSupabaseLive]
  );

  const verifyUser = useCallback(
    async (id: string, verified: boolean) => {
      setUsers((prev) =>
        prev.map((u) => (u.id === id ? { ...u, verified } : u))
      );
      setCurrentUser((prev) =>
        prev && prev.id === id ? { ...prev, verified } : prev
      );
      setCars((prev) =>
        prev.map((c) =>
          c.owner_id === id ? { ...c, owner_verified: verified } : c
        )
      );

      if (isMongoLive) {
        await fetch(`/api/users/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ verified }),
        });
        return;
      }

      if (isSupabaseLive) {
        const supabase = createClient();
        if (supabase) {
          await supabase.from("users").update({ verified }).eq("id", id);
        }
      }
    },
    [isMongoLive, isSupabaseLive]
  );

  const addReview = useCallback(
    async (reviewData: Omit<Review, "id" | "created_at">) => {
      const newReview: Review = {
        ...reviewData,
        id: `rev-${Date.now()}`,
        created_at: new Date().toISOString(),
      };

      if (isMongoLive) {
        const res = await fetch("/api/reviews", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(reviewData),
        });
        if (res.ok) {
          const data = await res.json();
          const savedReview = data.review as Review;
          setReviews((prev) => [savedReview, ...prev]);
          setCars((prevCars) =>
            prevCars.map((c) =>
              c.id === reviewData.car_id
                ? {
                    ...c,
                    rating: Number(data.rating),
                    reviews_count: Number(data.reviews_count),
                  }
                : c
            )
          );
          return;
        }
      }

      if (isSupabaseLive) {
        const supabase = createClient();
        if (supabase) {
          const { data } = await supabase
            .from("reviews")
            .insert({
              car_id: reviewData.car_id,
              user_id: reviewData.user_id,
              user_name: reviewData.user_name,
              rating: reviewData.rating,
              comment: reviewData.comment,
            })
            .select()
            .single();
          if (data) {
            newReview.id = data.id;
            newReview.created_at = data.created_at;
          }
        }
      }

      setReviews((prev) => {
        const next = [newReview, ...prev];
        const carReviews = next.filter((r) => r.car_id === reviewData.car_id);
        const avg =
          carReviews.reduce((acc, r) => acc + r.rating, 0) /
          Math.max(1, carReviews.length);
        const roundedAvg = Number(avg.toFixed(1));

        setCars((prevCars) =>
          prevCars.map((c) => {
            if (c.id !== reviewData.car_id) return c;
            const nextCount = Math.max(c.reviews_count + 1, carReviews.length);
            if (isSupabaseLive) {
              const supabase = createClient();
              if (supabase) {
                supabase
                  .from("cars")
                  .update({ rating: roundedAvg, reviews_count: nextCount })
                  .eq("id", c.id);
              }
            }
            return {
              ...c,
              rating: roundedAvg,
              reviews_count: nextCount,
            };
          })
        );
        return next;
      });
    },
    [isMongoLive, isSupabaseLive]
  );

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEYS.CARS);
    localStorage.removeItem(STORAGE_KEYS.USERS);
    localStorage.removeItem(STORAGE_KEYS.BOOKINGS);
    localStorage.removeItem(STORAGE_KEYS.REVIEWS);
    setCars(INITIAL_CARS);
    setUsers(INITIAL_USERS);
    setBookings(INITIAL_BOOKINGS);
    setReviews(INITIAL_REVIEWS);
    setCurrentUser(INITIAL_USERS[0]);
  }, []);

  return (
    <DriveNowContext.Provider
      value={{
        cars,
        users,
        bookings,
        reviews,
        currentUser,
        isHydrated,
        isSupabaseLive,
        isMongoLive,
        dbMode,
        loginWithOtp,
        verifyOtp,
        switchDemoRole,
        updateProfile,
        logout,
        addCar,
        updateCar,
        deleteCar,
        approveCar,
        createBooking,
        updateBookingStatus,
        verifyUser,
        addReview,
        resetDemoData,
      }}
    >
      {children}
    </DriveNowContext.Provider>
  );
}

export function useDriveNow() {
  const ctx = useContext(DriveNowContext);
  if (!ctx) {
    throw new Error("useDriveNow must be used inside DriveNowProvider");
  }
  return ctx;
}
