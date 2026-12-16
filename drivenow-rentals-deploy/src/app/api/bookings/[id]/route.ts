import { NextResponse } from "next/server";
import { getMongoDb, isMongoConfigured } from "@/lib/mongodb";
import { Booking, BookingStatus } from "@/types";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isMongoConfigured()) {
    return NextResponse.json(
      { error: "MongoDB is not configured" },
      { status: 503 }
    );
  }

  try {
    const { id } = await context.params;
    const body = (await request.json()) as { status?: BookingStatus };
    if (!body.status) {
      return NextResponse.json(
        { error: "Booking status is required" },
        { status: 400 }
      );
    }

    const nextPaymentStatus =
      body.status === "rejected" || body.status === "cancelled"
        ? "refunded"
        : undefined;

    const db = await getMongoDb();
    await db.collection<Booking>("bookings").updateOne(
      { id },
      {
        $set: nextPaymentStatus
          ? { status: body.status, payment_status: nextPaymentStatus }
          : { status: body.status },
      }
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PATCH /api/bookings/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to update booking in MongoDB" },
      { status: 500 }
    );
  }
}
