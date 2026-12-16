import { NextResponse } from "next/server";
import {
  ensureMongoSeeded,
  getMongoDb,
  isMongoConfigured,
  stripMongoId,
} from "@/lib/mongodb";
import { Car } from "@/types";

export async function GET() {
  if (!isMongoConfigured()) {
    return NextResponse.json(
      { error: "MongoDB is not configured" },
      { status: 503 }
    );
  }

  try {
    const db = await getMongoDb();
    await ensureMongoSeeded(db);
    const docs = await db
      .collection<Car>("cars")
      .find({})
      .sort({ created_at: -1 })
      .toArray();
    return NextResponse.json({ cars: docs.map(stripMongoId) });
  } catch (err) {
    console.error("GET /api/cars error:", err);
    return NextResponse.json(
      { error: "Failed to fetch cars from MongoDB" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  if (!isMongoConfigured()) {
    return NextResponse.json(
      { error: "MongoDB is not configured" },
      { status: 503 }
    );
  }

  try {
    const body = (await request.json()) as Partial<Car>;
    if (!body.name || !body.brand || !body.price_per_day || !body.owner_id) {
      return NextResponse.json(
        { error: "Missing required car fields" },
        { status: 400 }
      );
    }

    const db = await getMongoDb();
    await ensureMongoSeeded(db);

    const newCar: Car = {
      id: body.id || `car-${Date.now()}`,
      owner_id: body.owner_id,
      owner_name: body.owner_name,
      owner_phone: body.owner_phone,
      owner_verified: body.owner_verified,
      name: body.name,
      brand: body.brand,
      model_year: Number(body.model_year || 2024),
      car_type: body.car_type || "SUV",
      price_per_day: Number(body.price_per_day),
      image: body.image || "",
      images: Array.isArray(body.images) ? body.images : [],
      seats: Number(body.seats || 5),
      fuel: body.fuel || "Petrol",
      transmission: body.transmission || "Auto",
      mileage: body.mileage || "18 km/l",
      ac: body.ac ?? true,
      features: Array.isArray(body.features) ? body.features : [],
      location: body.location || "Cyber Hub, Gurugram",
      available: body.available ?? true,
      approved: body.approved ?? false,
      rating: Number(body.rating ?? 5.0),
      reviews_count: Number(body.reviews_count ?? 0),
      created_at: body.created_at || new Date().toISOString(),
    };

    await db.collection<Car>("cars").insertOne(newCar);
    return NextResponse.json({ car: newCar }, { status: 201 });
  } catch (err) {
    console.error("POST /api/cars error:", err);
    return NextResponse.json(
      { error: "Failed to save car in MongoDB" },
      { status: 500 }
    );
  }
}
