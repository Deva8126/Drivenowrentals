import { NextResponse } from "next/server";
import {
  ensureMongoSeeded,
  getMongoDb,
  getMongoDbName,
  isMongoConfigured,
} from "@/lib/mongodb";

export async function GET() {
  if (!isMongoConfigured()) {
    return NextResponse.json({
      configured: false,
      connected: false,
      provider: "demo",
      database: getMongoDbName(),
      message: "Set MONGODB_URI in .env.local to connect MongoDB.",
    });
  }

  try {
    const db = await getMongoDb();
    await db.command({ ping: 1 });
    await ensureMongoSeeded(db);

    const [users, cars, bookings, reviews] = await Promise.all([
      db.collection("users").countDocuments(),
      db.collection("cars").countDocuments(),
      db.collection("bookings").countDocuments(),
      db.collection("reviews").countDocuments(),
    ]);

    return NextResponse.json({
      configured: true,
      connected: true,
      provider: "mongodb",
      database: getMongoDbName(),
      counts: { users, cars, bookings, reviews },
    });
  } catch (err) {
    console.error("MongoDB health check failed:", err);
    return NextResponse.json(
      {
        configured: true,
        connected: false,
        provider: "mongodb",
        database: getMongoDbName(),
        error: err instanceof Error ? err.message : "Unable to connect to MongoDB",
      },
      { status: 500 }
    );
  }
}
