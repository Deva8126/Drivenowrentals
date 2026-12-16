import { NextResponse } from "next/server";
import {
  ensureMongoSeeded,
  getMongoDb,
  isMongoConfigured,
  stripMongoId,
} from "@/lib/mongodb";
import { Booking, Car, Review, User } from "@/types";

export async function GET() {
  if (!isMongoConfigured()) {
    return NextResponse.json({ mode: "demo" });
  }

  try {
    const db = await getMongoDb();
    await ensureMongoSeeded(db);

    const [rawUsers, rawCars, rawBookings, rawReviews] = await Promise.all([
      db.collection<User>("users").find({}).sort({ created_at: -1 }).toArray(),
      db.collection<Car>("cars").find({}).sort({ created_at: -1 }).toArray(),
      db.collection<Booking>("bookings").find({}).sort({ created_at: -1 }).toArray(),
      db.collection<Review>("reviews").find({}).sort({ created_at: -1 }).toArray(),
    ]);

    const users = rawUsers.map(stripMongoId);
    const userMap = new Map(users.map((u) => [u.id, u]));

    const cars = rawCars.map((doc) => {
      const c = stripMongoId(doc);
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

    const carMap = new Map(cars.map((c) => [c.id, c]));

    const bookings = rawBookings.map((doc) => {
      const b = stripMongoId(doc);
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
    });

    const reviews = rawReviews.map(stripMongoId);

    return NextResponse.json({
      mode: "mongodb",
      users,
      cars,
      bookings,
      reviews,
    });
  } catch (err) {
    console.error("MongoDB bootstrap error:", err);
    return NextResponse.json(
      {
        mode: "demo",
        error: err instanceof Error ? err.message : "MongoDB unavailable",
      },
      { status: 500 }
    );
  }
}
