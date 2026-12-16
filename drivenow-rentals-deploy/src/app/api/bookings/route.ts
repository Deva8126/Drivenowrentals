import { NextResponse } from "next/server";
import {
  ensureMongoSeeded,
  getMongoDb,
  isMongoConfigured,
  stripMongoId,
} from "@/lib/mongodb";
import { Booking } from "@/types";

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
      .collection<Booking>("bookings")
      .find({})
      .sort({ created_at: -1 })
      .toArray();
    return NextResponse.json({ bookings: docs.map(stripMongoId) });
  } catch (err) {
    console.error("GET /api/bookings error:", err);
    return NextResponse.json(
      { error: "Failed to fetch bookings from MongoDB" },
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
    const body = (await request.json()) as Partial<Booking>;
    if (!body.car_id || !body.user_id || !body.start_date || !body.end_date) {
      return NextResponse.json(
        { error: "Missing required booking fields" },
        { status: 400 }
      );
    }

    const db = await getMongoDb();
    await ensureMongoSeeded(db);
    const bookingsCol = db.collection<Booking>("bookings");

    // Server-side date overlap conflict check against active reservations
    const conflict = await bookingsCol.findOne({
      car_id: body.car_id,
      status: { $in: ["pending", "confirmed"] },
      start_date: { $lte: body.end_date },
      end_date: { $gte: body.start_date },
    });

    if (conflict) {
      return NextResponse.json(
        { error: "Selected dates overlap with an existing reservation." },
        { status: 409 }
      );
    }

    const newBooking: Booking = {
      id: body.id || `bk-${Date.now()}`,
      booking_code: body.booking_code || `DN-${Date.now().toString().slice(-6)}`,
      car_id: body.car_id,
      user_id: body.user_id,
      car_name: body.car_name,
      car_image: body.car_image,
      car_location: body.car_location,
      owner_id: body.owner_id,
      start_date: body.start_date,
      end_date: body.end_date,
      days: Number(body.days || 1),
      base_amount: Number(body.base_amount || 0),
      insurance_amount: Number(body.insurance_amount || 0),
      tax_amount: Number(body.tax_amount || 0),
      total_price: Number(body.total_price || 0),
      driver_name: body.driver_name || "",
      driver_phone: body.driver_phone || "",
      driver_email: body.driver_email || "",
      license_number: body.license_number || "",
      license_url: body.license_url,
      status: body.status || "pending",
      payment_status: body.payment_status || "pending",
      payment_method: body.payment_method || "razorpay",
      razorpay_order_id: body.razorpay_order_id,
      razorpay_payment_id: body.razorpay_payment_id,
      created_at: body.created_at || new Date().toISOString(),
    };

    await bookingsCol.insertOne(newBooking);
    return NextResponse.json({ booking: newBooking }, { status: 201 });
  } catch (err) {
    console.error("POST /api/bookings error:", err);
    return NextResponse.json(
      { error: "Failed to save booking in MongoDB" },
      { status: 500 }
    );
  }
}
