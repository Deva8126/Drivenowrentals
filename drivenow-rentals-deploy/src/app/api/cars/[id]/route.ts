import { NextResponse } from "next/server";
import { getMongoDb, isMongoConfigured } from "@/lib/mongodb";
import { Car } from "@/types";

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
    const updates = (await request.json()) as Partial<Car>;
    const sanitized = { ...updates };
    delete (sanitized as Record<string, unknown>)._id;
    delete sanitized.id;

    const db = await getMongoDb();
    await db
      .collection<Car>("cars")
      .updateOne({ id }, { $set: sanitized });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PATCH /api/cars/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to update car in MongoDB" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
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
    const db = await getMongoDb();
    await db.collection<Car>("cars").deleteOne({ id });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/cars/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to delete car from MongoDB" },
      { status: 500 }
    );
  }
}
