import { NextResponse } from "next/server";
import { getMongoDb, isMongoConfigured, stripMongoId } from "@/lib/mongodb";
import { User } from "@/types";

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
    const body = (await request.json()) as Partial<User>;
    const updates: Partial<User> = {};

    if (typeof body.name === "string") updates.name = body.name;
    if (typeof body.phone === "string") updates.phone = body.phone;
    if (typeof body.license === "string") updates.license = body.license;
    if (typeof body.license_url === "string") updates.license_url = body.license_url;
    if (typeof body.verified === "boolean") updates.verified = body.verified;

    const db = await getMongoDb();
    await db.collection<User>("users").updateOne({ id }, { $set: updates });
    const updatedDoc = await db.collection<User>("users").findOne({ id });

    return NextResponse.json({
      ok: true,
      user: updatedDoc ? stripMongoId(updatedDoc) : null,
    });
  } catch (err) {
    console.error("PATCH /api/users/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to update user in MongoDB" },
      { status: 500 }
    );
  }
}
