import { NextResponse } from "next/server";
import {
  ensureMongoSeeded,
  getMongoDb,
  isMongoConfigured,
  OtpDocument,
  stripMongoId,
} from "@/lib/mongodb";
import { User, UserRole } from "@/types";

export async function POST(request: Request) {
  if (!isMongoConfigured()) {
    return NextResponse.json(
      { error: "MongoDB is not configured" },
      { status: 503 }
    );
  }

  try {
    const body = (await request.json()) as { email?: string };
    const email = body.email?.trim().toLowerCase();
    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const db = await getMongoDb();
    await ensureMongoSeeded(db);

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 10 * 60 * 1000);

    await db.collection<OtpDocument>("otps").updateOne(
      { email },
      {
        $set: {
          email,
          otp,
          createdAt: now.toISOString(),
          expiresAt: expiresAt.toISOString(),
        },
      },
      { upsert: true }
    );

    return NextResponse.json({ ok: true, demoOtp: otp });
  } catch (err) {
    console.error("POST /api/auth/otp error:", err);
    return NextResponse.json(
      { error: "Failed to generate OTP" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  if (!isMongoConfigured()) {
    return NextResponse.json(
      { error: "MongoDB is not configured" },
      { status: 503 }
    );
  }

  try {
    const body = (await request.json()) as {
      email?: string;
      otp?: string;
      role?: UserRole;
      name?: string;
      phone?: string;
    };

    const email = body.email?.trim().toLowerCase();
    const otp = body.otp?.trim();
    if (!email || !otp) {
      return NextResponse.json(
        { error: "Email and OTP are required." },
        { status: 400 }
      );
    }

    const db = await getMongoDb();
    await ensureMongoSeeded(db);

    const otpsCol = db.collection<OtpDocument>("otps");
    const otpDoc = await otpsCol.findOne({ email });

    if (
      !otpDoc ||
      otpDoc.otp !== otp ||
      new Date(otpDoc.expiresAt).getTime() < Date.now()
    ) {
      return NextResponse.json(
        { error: "Invalid or expired OTP code. Please try again." },
        { status: 400 }
      );
    }

    await otpsCol.deleteOne({ email });

    const usersCol = db.collection<User>("users");
    const existing = await usersCol.findOne({ email });
    const role: UserRole = body.role || existing?.role || "customer";

    if (existing) {
      const updatedFields: Partial<User> = {
        role,
        name: body.name?.trim() || existing.name,
        phone: body.phone?.trim() || existing.phone,
      };
      await usersCol.updateOne({ email }, { $set: updatedFields });
      const refreshed = await usersCol.findOne({ email });
      return NextResponse.json({
        user: refreshed ? stripMongoId(refreshed) : stripMongoId(existing),
      });
    }

    const newUser: User = {
      id: `u-${Date.now()}`,
      name: body.name?.trim() || email.split("@")[0],
      email,
      role,
      phone: body.phone?.trim() || "+91 98110 22334",
      verified: role === "admin",
      created_at: new Date().toISOString(),
    };
    await usersCol.insertOne(newUser);
    return NextResponse.json({ user: newUser }, { status: 201 });
  } catch (err) {
    console.error("PUT /api/auth/otp error:", err);
    return NextResponse.json(
      { error: "Failed to verify OTP" },
      { status: 500 }
    );
  }
}
